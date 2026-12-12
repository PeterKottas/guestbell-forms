import * as React from 'react';
import {
  Form,
  type FormHandle,
  Submit,
  Checkbox,
  Radio,
  RadioContainer,
  InputHeader,
  Button,
  Tags,
  type Tag,
  FormValidationSummary,
  type ValidatorTypes,
} from '../src';

const tagsValidators: ValidatorTypes[] = ['email'];

export function ValidationPage() {
  const formRef = React.useRef<FormHandle | null>(null);

  const [checkbox1, setCheckbox1] = React.useState(true);
  const [checkbox2, setCheckbox2] = React.useState(false);
  const [validateFormSubmit, setValidateFormSubmit] = React.useState(true);
  const [touchOn, setTouchOn] = React.useState<'blur' | 'focus'>('focus');
  const [submitDisablesInputs, setSubmitDisablesInputs] = React.useState(true);
  const [simulateUnmount, setSimulateUnmount] = React.useState(false);
  const [tags, setTags] = React.useState<Tag[]>([]);
  const [multipleReadonly] = React.useState(false);

  const resetForm = React.useCallback(() => {
    setCheckbox1(true);
    setCheckbox2(false);
    setTags([]);
  }, []);

  const touchAll = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    formRef.current?.touchAll();
  };

  const unTouchAll = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    formRef.current?.unTouchAll();
  };

  const submitForm = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.preventDefault();
    resetForm();
  };

  return (
    <div className="container">
      <div className="row  mt-5">
        <div className="col-lg-12">
          <div className="card">
            <div className="card-block p-0 input__form">
              <Checkbox
                label="Turn form validation on or off"
                onCheckedChange={(checked) => setValidateFormSubmit(checked)}
                checked={validateFormSubmit}
                title="Validate form submit"
              />
              <RadioContainer title="Touch on">
                <Radio
                  name="touch"
                  value="blur"
                  label="Blur"
                  result={touchOn}
                  onValueChange={(value) => setTouchOn(value as 'blur' | 'focus')}
                />
                <Radio
                  name="touch"
                  value="focus"
                  label="Focus"
                  result={touchOn}
                  onValueChange={(value) => setTouchOn(value as 'blur' | 'focus')}
                />
              </RadioContainer>
              <Checkbox
                label="Disables inputs"
                onCheckedChange={(checked) => setSubmitDisablesInputs(checked)}
                checked={submitDisablesInputs}
                title="Submit"
              />
              <Checkbox
                label="Unmount"
                onCheckedChange={(checked) => setSimulateUnmount(checked)}
                checked={simulateUnmount}
                title="Simulate"
              />
            </div>
          </div>
        </div>
      </div>
      <div className="row my-5">
        <div className="col-lg-12">
          <div className="card ">
            <div className="card-block p-0">
              {!simulateUnmount && (
                <Form
                  noValidate
                  ref={formRef}
                  onSubmit={submitForm}
                  extraComponents={{
                    'extra-check': {
                      isValid: checkbox2,
                      errors: checkbox2 ? [] : ['Please check custom context'],
                      name: 'Extra context',
                    },
                  }}
                >
                  <InputHeader
                    icon={<i className="material-icons md-48">edit</i>}
                    title="Example form"
                    subTitle="And this is subtitle. There's also icon on the left"
                    showExpandAll
                    type="hero"
                    collapsible
                    collapsedDefault={false}
                    mainButton={
                      <Submit type="primary" onClick={submitForm} validateForm={validateFormSubmit}>
                        Submit
                      </Submit>
                    }
                    extraButtons={[
                      <Button key={1} dropdown onClick={touchAll}>
                        Touch all
                      </Button>,
                      <Button key={2} dropdown onClick={unTouchAll}>
                        Un-touch all
                      </Button>,
                    ]}
                  >
                    <InputHeader title="Multiple" collapsible collapsedDefault={false}>
                      <Tags
                        title="Tags only email"
                        required
                        validationName="Tags only email"
                        label="With label"
                        maxTags={1}
                        allowNew
                        readOnly={multipleReadonly}
                        tags={tags}
                        onTagsChanged={setTags}
                        suggestionsEmptyComponent={null}
                        validators={tagsValidators}
                        existingTags={[{ id: 1, name: 'petokottas@gmail.com' }]}
                        valueNotAddedError="Email not added"
                      />
                      <Checkbox
                        required
                        label="Smart"
                        onCheckedChange={(checked) => setCheckbox1(checked)}
                        checked={checkbox1}
                        title="Dress code"
                      />
                      <Checkbox
                        label="Foreign context check"
                        onCheckedChange={(checked) => setCheckbox2(checked)}
                        checked={checkbox2}
                        title="Custom context"
                      />
                    </InputHeader>
                    <FormValidationSummary />
                  </InputHeader>
                </Form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ValidationPage;
