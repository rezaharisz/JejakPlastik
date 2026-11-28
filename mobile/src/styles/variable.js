import appTheme from '../theme';

export default {
  color: {
    overlay: 'rgba(0,0,0,0.5)',
    gray1: '#E5E5E5',
    gray2: '#D9D9D9',
    gray4: '#899FB0',
    gray6: '#F5F6F6',
    gray14: '#A4ADBE',
    gray15: '#727272',

    red: '#C4122F',
    redSoft: '#FFECEC',
    green: '#3DAE4F',
    greenSoft: '#DFFBE6',
    orange: '#E27413',
    orangeSoft: '#FFF7E5',
    blue: '#0A5EB0',
    blueSoft: '#DAECF4',

    // Plastic material colors (used for chips and charts)
    materialPet: '#0A5EB0',
    materialHdpe: '#E27413',
    materialPp: '#6F61D1',
    materialLdpe: '#229799',
    materialMixed: '#727272',

    light: '#FFFFFF',
    dark: '#0D0D0D',
    darkTranslucent: 'rgba(0,0,0,0.2)',
    hint: '#899FB0',
    warning: '#E53E3E',
    warningSoft: '#FCECEC',
    warningSoftBorder: '#F5BCBC',
    disable: '#EFEFEF',
    toastSuccess: '#69C779',
    toastError: '#FE6301',
    toastInfo: '#87CEFA',

    borderCard: '#E3EEE8',

    ...appTheme.color,
  },

  buttonOpacity: 0.8,
  disabledOpacity: 0.5,
};
