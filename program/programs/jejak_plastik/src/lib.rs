use anchor_lang::prelude::*;

declare_id!("FdsC9rJL6rfsAZVPJqtzxXrcni4hXZhmGPs2nypyVh4T");

pub const MAX_LINKS: usize = 10;
pub const MIXED_AREA: u32 = u32::MAX;
/// Accept tolerance between declared and received weight, in basis points (300 = 3%).
pub const TOLERANCE_BPS: u64 = 300;

#[program]
pub mod jejak_plastik {
    use super::*;

    /// One-time setup: stores the admin key that verifies participants.
    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let config = &mut ctx.accounts.config;
        config.admin = ctx.accounts.admin.key();
        config.bump = ctx.bumps.config;
        Ok(())
    }

    /// Registers a bank sampah, pengepul or recycler. Signed by the participant and the admin,
    /// so a registered participant is always verified.
    pub fn register_participant(
        ctx: Context<RegisterParticipant>,
        role: Role,
        area_code: u32,
    ) -> Result<()> {
        let p = &mut ctx.accounts.participant;
        p.authority = ctx.accounts.authority.key();
        p.role = role;
        p.area_code = area_code;
        p.verified = true;
        p.bump = ctx.bumps.participant;
        Ok(())
    }

    /// Bank sampah records a resident deposit. The resident signer is optional: without it the
    /// deposit is marked OPERATOR-confirmed (printed member card, no smartphone).
    pub fn create_deposit(
        ctx: Context<CreateDeposit>,
        lot_id: [u8; 16],
        material: Material,
        weight_grams: u64,
        evidence_hash: [u8; 32],
    ) -> Result<()> {
        require!(weight_grams > 0, JpError::ZeroWeight);
        let bank = &ctx.accounts.bank_participant;
        require!(bank.verified, JpError::NotVerified);
        require!(bank.role == Role::BankSampah, JpError::WrongRole);

        let confirmed_by = if ctx.accounts.resident.is_some() {
            ConfirmedBy::ResidentPhone
        } else {
            ConfirmedBy::Operator
        };

        let lot = &mut ctx.accounts.lot;
        lot.init(
            lot_id,
            material,
            weight_grams,
            bank.area_code,
            ctx.accounts.bank.key(),
            evidence_hash,
            confirmed_by,
            ctx.bumps.lot,
        )?;

        emit!(LotCreated {
            lot: lot.key(),
            kind: CreateKind::Deposit,
            holder: lot.holder,
            weight_grams,
        });
        Ok(())
    }

    /// Holder offers a Lot to a named receiver. The nonce goes in the QR code; a new offer
    /// or a cancel changes it, so older codes stop working.
    pub fn offer_lot(ctx: Context<OfferLot>, receiver: Pubkey, nonce: u64) -> Result<()> {
        let lot = &mut ctx.accounts.lot;
        require!(lot.status == LotStatus::Active, JpError::NotActive);
        require!(receiver != lot.holder, JpError::SelfOffer);
        require!(nonce != lot.nonce, JpError::NonceReused);
        lot.status = LotStatus::Offered;
        lot.offered_to = Some(receiver);
        lot.nonce = nonce;
        Ok(())
    }

    pub fn cancel_offer(ctx: Context<OfferLot>, new_nonce: u64) -> Result<()> {
        let lot = &mut ctx.accounts.lot;
        require!(lot.status == LotStatus::Offered, JpError::NotOffered);
        require!(new_nonce != lot.nonce, JpError::NonceReused);
        lot.status = LotStatus::Active;
        lot.offered_to = None;
        lot.nonce = new_nonce;
        Ok(())
    }

    /// Receiver scans, re-weighs and accepts. Within tolerance the Lot moves to the receiver
    /// with the receiver's weight; outside it the Lot is FLAGGED for both sides to resolve.
    pub fn accept_lot(ctx: Context<AcceptLot>, nonce: u64, received_grams: u64) -> Result<()> {
        require!(received_grams > 0, JpError::ZeroWeight);
        let rp = &ctx.accounts.receiver_participant;
        require!(rp.verified, JpError::NotVerified);

        let lot = &mut ctx.accounts.lot;
        require!(lot.status == LotStatus::Offered, JpError::CodeUsed);
        require!(
            lot.offered_to == Some(ctx.accounts.receiver.key()),
            JpError::NotReceiver
        );
        require!(lot.nonce == nonce, JpError::CodeUsed);

        let from = lot.holder;
        let diff = lot.weight_grams.abs_diff(received_grams);
        let within = (diff as u128) * 10_000 <= (lot.weight_grams as u128) * (TOLERANCE_BPS as u128);

        if within {
            lot.holder = ctx.accounts.receiver.key();
            lot.weight_grams = received_grams;
            lot.status = LotStatus::Active;
            lot.offered_to = None;
            lot.pending_grams = 0;
            emit!(LotTransferred { lot: lot.key(), from, to: lot.holder, received_grams });
        } else {
            lot.status = LotStatus::Flagged;
            lot.pending_grams = received_grams;
            emit!(LotFlagged {
                lot: lot.key(),
                declared_grams: lot.weight_grams,
                received_grams
            });
        }
        Ok(())
    }

    /// Holder resolves a FLAGGED Lot: either agree to the receiver's weight (Lot moves) or
    /// reject (Lot returns to the holder as ACTIVE).
    pub fn resolve_flag(ctx: Context<ResolveFlag>, agree: bool, new_nonce: u64) -> Result<()> {
        let lot = &mut ctx.accounts.lot;
        require!(lot.status == LotStatus::Flagged, JpError::NotFlagged);
        let from = lot.holder;
        if agree {
            let to = lot.offered_to.ok_or(JpError::NotReceiver)?;
            lot.holder = to;
            lot.weight_grams = lot.pending_grams;
            emit!(LotTransferred { lot: lot.key(), from, to, received_grams: lot.pending_grams });
        }
        lot.status = LotStatus::Active;
        lot.offered_to = None;
        lot.pending_grams = 0;
        lot.nonce = new_nonce;
        Ok(())
    }

    /// Combines 2..=10 ACTIVE Lots of one holder into a new Lot. Inputs are passed as writable
    /// remaining accounts. The program computes the weight; inputs become MERGED.
    pub fn merge_lots<'info>(
        ctx: Context<'info, MergeLots<'info>>,
        lot_id: [u8; 16],
    ) -> Result<()> {
        let inputs = ctx.remaining_accounts;
        require!(
            inputs.len() >= 2 && inputs.len() <= MAX_LINKS,
            JpError::BadInputCount
        );
        let holder = ctx.accounts.holder.key();
        let new_key = ctx.accounts.lot.key();

        let mut total: u64 = 0;
        let mut material: Option<Material> = None;
        let mut area: Option<u32> = None;
        let mut parents: Vec<Pubkey> = Vec::with_capacity(inputs.len());

        for ai in inputs.iter() {
            require!(ai.is_writable, JpError::InputNotWritable);
            require!(!parents.contains(ai.key), JpError::DuplicateInput);
            let mut input: Account<'info, Lot> = Account::try_from(ai)?;
            require!(input.status == LotStatus::Active, JpError::NotActive);
            require!(input.holder == holder, JpError::NotHolder);

            total = total.checked_add(input.weight_grams).ok_or(JpError::Overflow)?;
            material = Some(match material {
                None => input.material,
                Some(m) if m == input.material => m,
                Some(_) => Material::Mixed,
            });
            area = Some(match area {
                None => input.origin_area,
                Some(a) if a == input.origin_area => a,
                Some(_) => MIXED_AREA,
            });

            input.status = LotStatus::Merged;
            input.children = vec![new_key];
            input.exit(&crate::ID)?;
            parents.push(ai.key());
        }

        let lot = &mut ctx.accounts.lot;
        lot.init(
            lot_id,
            material.unwrap(),
            total,
            area.unwrap(),
            holder,
            [0u8; 32],
            ConfirmedBy::Operator,
            ctx.bumps.lot,
        )?;
        lot.parents = parents;

        emit!(LotCreated { lot: new_key, kind: CreateKind::Merge, holder, weight_grams: total });
        Ok(())
    }

    /// Splits one ACTIVE Lot into two new Lots (repeat to get more parts).
    /// The parts may weigh less than the original (sorting loss), never more.
    pub fn split_lot(
        ctx: Context<SplitLot>,
        lot_a_id: [u8; 16],
        lot_b_id: [u8; 16],
        grams_a: u64,
        grams_b: u64,
    ) -> Result<()> {
        require!(grams_a > 0 && grams_b > 0, JpError::ZeroWeight);
        let holder = ctx.accounts.holder.key();
        let source_key = ctx.accounts.source.key();
        let a_key = ctx.accounts.lot_a.key();
        let b_key = ctx.accounts.lot_b.key();

        let source = &mut ctx.accounts.source;
        require!(source.status == LotStatus::Active, JpError::NotActive);
        require!(source.holder == holder, JpError::NotHolder);
        let sum = grams_a.checked_add(grams_b).ok_or(JpError::Overflow)?;
        require!(sum <= source.weight_grams, JpError::SplitTooHeavy);

        source.status = LotStatus::Split;
        source.children = vec![a_key, b_key];
        let (material, area) = (source.material, source.origin_area);

        let a = &mut ctx.accounts.lot_a;
        a.init(lot_a_id, material, grams_a, area, holder, [0u8; 32], ConfirmedBy::Operator, ctx.bumps.lot_a)?;
        a.parents = vec![source_key];
        let b = &mut ctx.accounts.lot_b;
        b.init(lot_b_id, material, grams_b, area, holder, [0u8; 32], ConfirmedBy::Operator, ctx.bumps.lot_b)?;
        b.parents = vec![source_key];

        emit!(LotCreated { lot: a_key, kind: CreateKind::Split, holder, weight_grams: grams_a });
        emit!(LotCreated { lot: b_key, kind: CreateKind::Split, holder, weight_grams: grams_b });
        Ok(())
    }

    /// Final step: the recycler that holds an ACTIVE Lot marks it RECYCLED. Every other
    /// instruction needs ACTIVE (or OFFERED/FLAGGED), so a recycled Lot can never change again.
    pub fn mark_recycled(ctx: Context<MarkRecycled>) -> Result<()> {
        let p = &ctx.accounts.holder_participant;
        require!(p.verified, JpError::NotVerified);
        require!(p.role == Role::Recycler, JpError::WrongRole);
        let lot = &mut ctx.accounts.lot;
        require!(lot.status == LotStatus::Active, JpError::NotActive);
        lot.status = LotStatus::Recycled;
        emit!(LotRecycled {
            lot: lot.key(),
            recycler: lot.holder,
            weight_grams: lot.weight_grams,
            at: Clock::get()?.unix_timestamp,
        });
        Ok(())
    }
}

// ---------------------------------------------------------------------------
// Accounts
// ---------------------------------------------------------------------------

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(init, payer = payer, space = 8 + Config::INIT_SPACE, seeds = [b"config"], bump)]
    pub config: Account<'info, Config>,
    pub admin: Signer<'info>,
    #[account(mut)]
    pub payer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct RegisterParticipant<'info> {
    #[account(seeds = [b"config"], bump = config.bump, has_one = admin)]
    pub config: Account<'info, Config>,
    #[account(
        init,
        payer = payer,
        space = 8 + Participant::INIT_SPACE,
        seeds = [b"participant", authority.key().as_ref()],
        bump
    )]
    pub participant: Account<'info, Participant>,
    pub authority: Signer<'info>,
    pub admin: Signer<'info>,
    #[account(mut)]
    pub payer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(lot_id: [u8; 16])]
pub struct CreateDeposit<'info> {
    #[account(
        init,
        payer = payer,
        space = 8 + Lot::INIT_SPACE,
        seeds = [b"lot", lot_id.as_ref()],
        bump
    )]
    pub lot: Account<'info, Lot>,
    #[account(seeds = [b"participant", bank.key().as_ref()], bump = bank_participant.bump)]
    pub bank_participant: Account<'info, Participant>,
    pub bank: Signer<'info>,
    pub resident: Option<Signer<'info>>,
    #[account(mut)]
    pub payer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct OfferLot<'info> {
    #[account(mut, seeds = [b"lot", lot.lot_id.as_ref()], bump = lot.bump, has_one = holder @ JpError::NotHolder)]
    pub lot: Account<'info, Lot>,
    pub holder: Signer<'info>,
}

#[derive(Accounts)]
pub struct AcceptLot<'info> {
    #[account(mut, seeds = [b"lot", lot.lot_id.as_ref()], bump = lot.bump)]
    pub lot: Account<'info, Lot>,
    #[account(seeds = [b"participant", receiver.key().as_ref()], bump = receiver_participant.bump)]
    pub receiver_participant: Account<'info, Participant>,
    pub receiver: Signer<'info>,
}

#[derive(Accounts)]
pub struct ResolveFlag<'info> {
    #[account(mut, seeds = [b"lot", lot.lot_id.as_ref()], bump = lot.bump, has_one = holder @ JpError::NotHolder)]
    pub lot: Account<'info, Lot>,
    pub holder: Signer<'info>,
}

#[derive(Accounts)]
#[instruction(lot_id: [u8; 16])]
pub struct MergeLots<'info> {
    #[account(
        init,
        payer = payer,
        space = 8 + Lot::INIT_SPACE,
        seeds = [b"lot", lot_id.as_ref()],
        bump
    )]
    pub lot: Account<'info, Lot>,
    pub holder: Signer<'info>,
    #[account(mut)]
    pub payer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(lot_a_id: [u8; 16], lot_b_id: [u8; 16])]
pub struct SplitLot<'info> {
    #[account(mut, seeds = [b"lot", source.lot_id.as_ref()], bump = source.bump)]
    pub source: Account<'info, Lot>,
    #[account(init, payer = payer, space = 8 + Lot::INIT_SPACE, seeds = [b"lot", lot_a_id.as_ref()], bump)]
    pub lot_a: Account<'info, Lot>,
    #[account(init, payer = payer, space = 8 + Lot::INIT_SPACE, seeds = [b"lot", lot_b_id.as_ref()], bump)]
    pub lot_b: Account<'info, Lot>,
    pub holder: Signer<'info>,
    #[account(mut)]
    pub payer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct MarkRecycled<'info> {
    #[account(mut, seeds = [b"lot", lot.lot_id.as_ref()], bump = lot.bump, has_one = holder @ JpError::NotHolder)]
    pub lot: Account<'info, Lot>,
    #[account(seeds = [b"participant", holder.key().as_ref()], bump = holder_participant.bump)]
    pub holder_participant: Account<'info, Participant>,
    pub holder: Signer<'info>,
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

#[account]
#[derive(InitSpace)]
pub struct Config {
    pub admin: Pubkey,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Participant {
    pub authority: Pubkey,
    pub role: Role,
    /// Kelurahan code: public area only, never a street address.
    pub area_code: u32,
    pub verified: bool,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Lot {
    pub lot_id: [u8; 16],
    pub material: Material,
    pub weight_grams: u64,
    pub origin_area: u32,
    pub holder: Pubkey,
    pub status: LotStatus,
    pub offered_to: Option<Pubkey>,
    pub nonce: u64,
    /// Receiver's weight while FLAGGED.
    pub pending_grams: u64,
    #[max_len(10)]
    pub parents: Vec<Pubkey>,
    #[max_len(10)]
    pub children: Vec<Pubkey>,
    /// Hash of the photo and scale reading stored off-chain.
    pub evidence_hash: [u8; 32],
    pub confirmed_by: ConfirmedBy,
    pub created_at: i64,
    pub bump: u8,
}

impl Lot {
    #[allow(clippy::too_many_arguments)]
    fn init(
        &mut self,
        lot_id: [u8; 16],
        material: Material,
        weight_grams: u64,
        origin_area: u32,
        holder: Pubkey,
        evidence_hash: [u8; 32],
        confirmed_by: ConfirmedBy,
        bump: u8,
    ) -> Result<()> {
        self.lot_id = lot_id;
        self.material = material;
        self.weight_grams = weight_grams;
        self.origin_area = origin_area;
        self.holder = holder;
        self.status = LotStatus::Active;
        self.offered_to = None;
        self.nonce = 0;
        self.pending_grams = 0;
        self.parents = vec![];
        self.children = vec![];
        self.evidence_hash = evidence_hash;
        self.confirmed_by = confirmed_by;
        self.created_at = Clock::get()?.unix_timestamp;
        self.bump = bump;
        Ok(())
    }
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
pub enum Role {
    BankSampah,
    Pengepul,
    Recycler,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
pub enum Material {
    Pet,
    Hdpe,
    Pp,
    Ldpe,
    Mixed,
    Custom { id: [u8; 32] },
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
pub enum LotStatus {
    Active,
    Offered,
    Merged,
    Split,
    Flagged,
    /// Final: processed by the recycler. Added last so existing Lots keep their encoding.
    Recycled,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
pub enum ConfirmedBy {
    ResidentPhone,
    Operator,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub enum CreateKind {
    Deposit,
    Merge,
    Split,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn custom_material_keeps_existing_variant_tags() {
        let existing = [
            Material::Pet,
            Material::Hdpe,
            Material::Pp,
            Material::Ldpe,
            Material::Mixed,
        ];
        for (tag, material) in existing.iter().enumerate() {
            let mut bytes = Vec::new();
            material.serialize(&mut bytes).unwrap();
            assert_eq!(bytes, vec![tag as u8]);
            assert!(Material::try_from_slice(&bytes).unwrap() == *material);
        }

        assert_eq!(Material::INIT_SPACE, 33);
        let custom = Material::Custom { id: [0x5a; 32] };
        let mut bytes = Vec::new();
        custom.serialize(&mut bytes).unwrap();
        assert_eq!(bytes.len(), 33);
        assert_eq!(bytes[0], 5);
        assert!(Material::try_from_slice(&bytes).unwrap() == custom);
    }
}

// ---------------------------------------------------------------------------
// Events (the server indexes these for the trace view)
// ---------------------------------------------------------------------------

#[event]
pub struct LotCreated {
    pub lot: Pubkey,
    pub kind: CreateKind,
    pub holder: Pubkey,
    pub weight_grams: u64,
}

#[event]
pub struct LotTransferred {
    pub lot: Pubkey,
    pub from: Pubkey,
    pub to: Pubkey,
    pub received_grams: u64,
}

#[event]
pub struct LotFlagged {
    pub lot: Pubkey,
    pub declared_grams: u64,
    pub received_grams: u64,
}

#[event]
pub struct LotRecycled {
    pub lot: Pubkey,
    pub recycler: Pubkey,
    pub weight_grams: u64,
    pub at: i64,
}

#[error_code]
pub enum JpError {
    #[msg("Weight must be greater than zero")]
    ZeroWeight,
    #[msg("Participant is not verified")]
    NotVerified,
    #[msg("Participant has the wrong role for this action")]
    WrongRole,
    #[msg("Lot is not active")]
    NotActive,
    #[msg("Lot is not offered")]
    NotOffered,
    #[msg("Lot is not flagged")]
    NotFlagged,
    #[msg("This code has already been used")]
    CodeUsed,
    #[msg("This Lot was not offered to you")]
    NotReceiver,
    #[msg("Only the current holder can do this")]
    NotHolder,
    #[msg("Cannot offer a Lot to its own holder")]
    SelfOffer,
    #[msg("Nonce must change")]
    NonceReused,
    #[msg("Merge needs 2 to 10 Lots")]
    BadInputCount,
    #[msg("Merge input must be writable")]
    InputNotWritable,
    #[msg("Same Lot passed twice")]
    DuplicateInput,
    #[msg("Split parts weigh more than the original")]
    SplitTooHeavy,
    #[msg("Arithmetic overflow")]
    Overflow,
}
