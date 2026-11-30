import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const STEAM_ID_PATTERN = /^\d{17}$/;
export const TRADE_LINK_PATTERN = /^https:\/\/steamcommunity\.com\/tradeoffer\/new\/\?partner=\d+&token=[\w-]+$/;

function patternValidator(pattern: RegExp, errorKey: string): ValidatorFn {
  return (control: AbstractControl<unknown>): ValidationErrors | null => {
    const value = control.value;
    return typeof value !== 'string' || value === '' || pattern.test(value) ? null : { [errorKey]: true };
  };
}

export const steamIdValidator = patternValidator(STEAM_ID_PATTERN, 'steamId');
export const tradeLinkValidator = patternValidator(TRADE_LINK_PATTERN, 'tradeLink');

const ERROR_MESSAGES: Record<string, string> = {
  required: 'This field is required.',
  steamId: 'Enter a 17-digit SteamID64.',
  tradeLink: 'Enter a Steam trade offer URL.',
  min: 'Enter a positive number.',
  maxlength: 'This value is too long.',
};

export function controlError(control: AbstractControl): string | null {
  const key = Object.keys(control.errors ?? {})[0];
  return key ? (ERROR_MESSAGES[key] ?? 'This value is invalid.') : null;
}
