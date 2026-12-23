import { Form } from '@base-ui/react/form';
import { useState } from 'react';

import { Button } from '../../atoms/Button/Button';
import { Checkbox } from '../../atoms/Checkbox/Checkbox';
import { Input } from '../../atoms/Input/Input';
import { Radio } from '../../atoms/Radio/Radio';
import { RadioGroup } from '../../atoms/RadioGroup/RadioGroup';
import { Switch } from '../../atoms/Switch/Switch';
import { Textarea } from '../../atoms/Textarea/Textarea';
import { FormField } from '../../molecules/FormField/FormField';
import type { ContactPreferencesCopy } from './contact-preferences.types';

import styles from './ContactPreferences.module.css';

export function ContactPreferences({ copy }: { copy: ContactPreferencesCopy }) {
  const [submitted, setSubmitted] = useState(false);

  return (
    <Form
      className={styles.root}
      onFormSubmit={() => {
        setSubmitted(true);
      }}
    >
      <div className={styles.intro}>
        <h2>{copy.title}</h2>
        <p>{copy.intro}</p>
      </div>
      <FormField label={copy.name} name="name" required>
        <Input autoComplete="name" required />
      </FormField>
      <FormField label={copy.email} name="email" required>
        <Input autoComplete="email" required type="email" />
      </FormField>
      <FormField description={copy.messageHelp} label={copy.message} name="message" required>
        <Textarea required rows={4} />
      </FormField>
      <fieldset className={styles.group}>
        <legend>{copy.preferredReply}</legend>
        <RadioGroup defaultValue="email" name="reply">
          <Radio value="email">{copy.email}</Radio>
          <Radio value="phone">{copy.phone}</Radio>
        </RadioGroup>
      </fieldset>
      <Checkbox name="copy">{copy.sendCopy}</Checkbox>
      <Switch name="updates">{copy.updates}</Switch>
      <Button type="submit">{copy.submit}</Button>
      {submitted ? (
        <p aria-live="polite" className={styles.success}>
          {copy.success}
        </p>
      ) : null}
    </Form>
  );
}
