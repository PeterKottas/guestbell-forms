import * as React from 'react';
import type { ButtonProps } from '../components/button';
import type { CheckboxProps } from '../components/checkbox';
import type { DropdownProps } from '../components/dropdown';
import type { DynamicSubmitProps } from '../components/dynamicSubmit';
import type { ExternalValidationComponentProps } from '../components/externalValidationComponent';
import type { FormProps } from '../form/Form';
import type { InputGroupProps } from '../components/inputGroup';
import type { InputHeaderProps } from '../components/inputHeader';
import type { MoneyProps } from '../components/money';
import type { NumberInputProps } from '../components/numberInput';
import type { OpeningHoursDayProps } from '../components/openingHours/openingHoursDay';
import type { OpeningHoursSpecialProps } from '../components/openingHours/openingHoursSpecial';
import type { OpeningHoursWeekProps } from '../components/openingHours/openingHoursWeek';
import type { RadioProps } from '../components/radio';
import type { RadioContainerProps } from '../components/radioContainer';
import type { SelectProps } from '../components/select';
import type { SubmitProps } from '../components/submit';
import type { TagsProps } from '../components/tags';
import type { TextProps } from '../components/text';
import type { TextAreaProps } from '../components/textArea';
import type { TimeProps } from '../components/time';
import type { TimeSpanProps } from '../components/timeSpan';

export interface ThemeableComponents {
  button: ButtonProps;
  checkbox: CheckboxProps;
  dropdown: DropdownProps;
  dynamicSubmit: DynamicSubmitProps;
  externalValidationComponent: ExternalValidationComponentProps;
  form: FormProps;
  inputGroup: InputGroupProps;
  inputHeader: InputHeaderProps;
  money: MoneyProps;
  numberInput: NumberInputProps;
  openingHoursDay: OpeningHoursDayProps;
  openingHoursSpecial: OpeningHoursSpecialProps;
  openingHoursWeek: OpeningHoursWeekProps;
  radio: RadioProps;
  radioContainer: RadioContainerProps;
  select: SelectProps;
  submit: SubmitProps;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tags: TagsProps<any, any>;
  text: TextProps;
  textArea: TextAreaProps;
  time: TimeProps;
  timeSpan: TimeSpanProps;
}

export type ThemeOverrides = {
  [K in keyof ThemeableComponents]?: {
    props?: Partial<ThemeableComponents[K]>;
  };
};

export interface Theme {
  overrides?: ThemeOverrides;
}

export const ThemeContext = React.createContext<Theme | undefined>(undefined);
