import * as React from 'react';
import clsx from 'clsx';
import { useThemeProps } from '../../theme/useThemeProps';
import { useFormField } from '../../form/useFormField';
import type { FieldApi } from '../../form/formStore';
import { defaultBaseTranslations, fieldName, type FieldProps } from '../../form/fieldProps';
import { runValidation } from '../../validators/runValidation';
import type { ValidationError } from '../../validators';
import { FieldLabel, FieldMessages } from '../../form/FieldParts';
import { InputGroup } from '../inputGroup/InputGroup';
import { Button } from '../button/Button';
import { AddIcon } from '../../icons';
import { Select, type SelectValue } from '../select/Select';
import { Text } from '../text/Text';

export interface MoneyWithCurrency {
  value: number | undefined;
  currency: SelectValue;
}

export const defaultMoneyTranslations = {
  ...defaultBaseTranslations,
  cannotRemoveDefaultCurrency: 'Cannot remove default currency',
  removePrice: 'Remove price',
  addPrice: 'Add price',
  addNewCurrency: 'Add new currency',
};

export type MoneyTranslations = Partial<typeof defaultMoneyTranslations>;

export type MoneyHandle = FieldApi;

export interface MoneyProps extends FieldProps<MoneyTranslations> {
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onPricesChange: (prices: MoneyWithCurrency[]) => void;
  allowMultiple?: boolean;
  currencies: SelectValue[];
  prices: MoneyWithCurrency[];
  disableDelete?: boolean;
}

function validateMoney(
  prices: MoneyWithCurrency[],
  required: boolean | undefined,
  customValidators: MoneyProps['customValidators'],
  requiredMessage: ValidationError
) {
  const errors: ValidationError[] = [];
  if (required) {
    if (prices.length === 0) {
      errors.push(requiredMessage);
    } else if (prices.some((p) => p.value === undefined || p.value === null)) {
      errors.push(requiredMessage);
    }
  }
  for (const price of prices) {
    const str = price.value === undefined || price.value === null ? '' : String(price.value);
    const row = runValidation(str, { required: false, customValidators, requiredMessage });
    if (!row.isValid) errors.push(...row.errors);
  }
  return { isValid: errors.length === 0, errors };
}

export const Money = React.forwardRef<MoneyHandle, MoneyProps>(function Money(inProps, ref) {
  const props = useThemeProps('money', inProps, {
    allowMultiple: false,
    translations: defaultMoneyTranslations,
  });

  if (!props.currencies?.length) {
    throw new Error('No currencies supplied to money input');
  }

  const { prices, currencies, onPricesChange } = props;
  const translations = props.translations;
  const requiredMessage = translations.required;
  const [focused, setFocused] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const focusTimeoutRef = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  React.useLayoutEffect(() => {
    const forced = currencies.filter((c) => c.forceSelected);
    const missing = forced.filter((c) => !prices.find((p) => p.currency.value === c.value));
    if (missing.length > 0) {
      onPricesChange(prices.concat(missing.map((c) => ({ currency: c, value: undefined as number | undefined }))));
    }
    // Mount-only: mirrors v3 constructor side effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(
    () => () => {
      if (focusTimeoutRef.current !== undefined) clearTimeout(focusTimeoutRef.current);
    },
    []
  );

  const validation = React.useMemo(
    () => validateMoney(prices, props.required, props.customValidators, requiredMessage),
    [prices, props.required, props.customValidators, requiredMessage]
  );

  const field = useFormField({
    validation,
    name: fieldName(props),
    errors: props.errors,
    ignoreContext: props.ignoreContext,
    touchOn: props.touchOn,
    defaultTouched: props.defaultTouched,
    disabled: props.disabled,
    showValidation: props.showValidation,
    onFocus: props.onFocus,
    onBlur: props.onBlur,
    onErrorsChanged: props.onErrorsChanged,
    focusRef: containerRef,
  });

  React.useImperativeHandle(ref, () => ({ ...field.api }), [field.api]);

  const onFocus = () => {
    setFocused(true);
    field.handleFocus();
  };

  const onBlur = () => {
    setFocused(false);
    field.handleBlur();
  };

  const onTheFlightValidate = (value: string) => {
    const num = Number(value);
    const parts = value.split('.');
    if (parts.length > 1 && parts[parts.length - 1].length > 2) return false;
    if (!Number.isNaN(num)) return true;
    return !num;
  };

  const onCurrencyChanged =
    (index: number, currentCurrencies: SelectValue[]) => (e: React.ChangeEvent<HTMLSelectElement>) => {
      const newPrices: MoneyWithCurrency[] = [...prices];
      const match = currentCurrencies.find((cc) => cc.value.toString() === e.target.value);
      if (match) newPrices[index] = { ...newPrices[index], currency: match };
      onPricesChange(newPrices);
      if (!field.touched) field.api.touch();
    };

  const onPriceChanged = (index: number) => (value: number | undefined) => {
    const newPrices: MoneyWithCurrency[] = [...prices];
    if (value === undefined || Number.isNaN(value)) {
      newPrices[index] = { ...newPrices[index], value: undefined };
    } else {
      newPrices[index] = { ...newPrices[index], value };
    }
    onPricesChange(newPrices);
    if (!field.touched) field.api.touch();
  };

  const removePriceClick = (index: number) => () => {
    onPricesChange(prices.filter((_, itemIndex) => itemIndex !== index));
    if (!field.touched) field.api.touch();
  };

  const addPriceClick = (unusedCurrencies: SelectValue[]) => () => {
    onPricesChange(prices.concat([{ value: undefined, currency: unusedCurrencies[0] }]));
    focusTimeoutRef.current = setTimeout(() => {
      const inputs = containerRef.current?.querySelectorAll('input');
      if (inputs?.length) inputs[inputs.length - 1].focus();
    }, 0);
    if (!field.touched) field.api.touch();
  };

  let unusedCurrencies = currencies;

  const rows = prices.map((item, index) => {
    const currentCurrencies = currencies.filter(
      (c) =>
        prices.filter((priceCurrency, priceIndex) => priceIndex !== index && priceCurrency.currency.value === c.value)
          .length === 0
    );
    const currency = currencies.find((c) => c.value === item.currency.value);
    unusedCurrencies = unusedCurrencies.filter((c) => c.value !== item.currency.value);

    if (!currentCurrencies.length) return null;

    return (
      <div key={index}>
        {currentCurrencies.length > 1 ? (
          <Select
            {...(props.id && {
              id: props.id + '-currency-select-' + index.toString(),
            })}
            ignoreContext
            onFocus={onFocus}
            onBlur={onBlur}
            className="money-input__select m-0"
            values={currentCurrencies}
            onChange={onCurrencyChanged(index, currentCurrencies)}
            value={item.currency.value.toString()}
            defaultEmpty={false}
          />
        ) : (
          <span className="money-input__currencyLabel">{currentCurrencies[0]?.label}</span>
        )}
        <Text
          {...(props.id && {
            id: props.id + '-amount-input-' + index.toString(),
          })}
          ignoreContext
          onFocus={onFocus}
          onBlur={onBlur}
          onChange={props.onChange}
          onTheFlightValidate={onTheFlightValidate}
          placeholder="0.00"
          className="money-input__text m-0"
          number={item.value}
          onNumberChange={onPriceChanged(index)}
          showValidation={false}
        />
        {!props.disableDelete && prices.length > 0 && (
          <Button
            {...(props.id && {
              id: props.id + '-remove-button-' + index.toString(),
            })}
            blank
            type="error"
            onClick={removePriceClick(index)}
            className="transform-rotate--45 line-height--0"
            buttonProps={{
              title:
                currency && currency.forceSelected
                  ? translations.cannotRemoveDefaultCurrency
                  : translations.removePrice,
            }}
            circular
            disabled={Boolean(currency && currency.forceSelected)}
          >
            <AddIcon />
          </Button>
        )}
      </div>
    );
  });

  return (
    <InputGroup title={props.title} tooltip={props.tooltip} className={props.inputGroupClassName}>
      <div
        {...(props.id && { id: props.id })}
        className={clsx('input__base money-input', field.validationClass, props.className)}
        ref={(node) => {
          (containerRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
          (field.containerRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
        }}
      >
        {rows}
        {(props.allowMultiple || (prices && !prices.length)) && unusedCurrencies.length ? (
          <Button
            blank
            {...(props.id && { id: props.id + '-add-button' })}
            type="primary"
            className="line-height--0 align-self-start"
            onClick={addPriceClick(unusedCurrencies)}
            circular
            buttonProps={{
              title: prices && prices.length === 0 ? translations.addPrice : translations.addNewCurrency,
            }}
          >
            <AddIcon />
          </Button>
        ) : null}
        <span className="highlight" />
        <span className={clsx('bar', { focused })} />
        <FieldMessages
          errors={field.shownErrors}
          infoText={props.infoText}
          isValid={validation.isValid}
          hidden={props.disabled || props.showValidation === false}
        />
        {props.label && (
          <label className={prices && focused ? 'label--focused' : ''}>
            <FieldLabel
              label={props.label}
              title={props.title}
              tooltip={props.tooltip}
              tooltipProps={props.tooltipProps}
            />
          </label>
        )}
      </div>
    </InputGroup>
  );
});
