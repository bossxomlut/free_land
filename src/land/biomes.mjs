const families={
 grass:'grass',meadow:'grass',savanna:'grass',
 sand:'sand',canyon:'sand',
 stone:'stone',snow:'stone',ice:'stone',volcano:'stone',crystal:'stone',
 moss:'moss',jungle:'moss',mushroom:'moss',swamp:'moss',
 water:'water',river:'water',coral:'water'
};
export const familyOf=type=>families[type]||type;
