import { welcomeCopy } from '../../content/welcome';

export function TemplateWelcome() {
  return (
    <main>
      <h1>{welcomeCopy.title}</h1>
      <p>{welcomeCopy.message}</p>
    </main>
  );
}
