import themeSource from '../../../styles/theme.css?raw';
import tokensSource from '../../../styles/tokens.css?raw';
import styles from './Tokens.module.css';

const lightTokens = new Map(
  [...themeSource.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((match) => [match[1] ?? '', match[2] ?? '']),
);
const tokens = [...tokensSource.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((match) => ({
  name: match[1] ?? '',
  dark: match[2] ?? '',
  light: lightTokens.get(match[1] ?? ''),
}));

export function Tokens() {
  return (
    <main className={styles.root}>
      <h1>Design tokens</h1>
      <p>
        Values below are read directly from the application stylesheet. Change the toolbar theme to see them in context.
      </p>
      <div aria-label="Token values" className={styles.scroll} role="region">
        <table>
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col">Dark</th>
              <th scope="col">Light override</th>
            </tr>
          </thead>
          <tbody>
            {tokens.map(({ name, dark, light }) => (
              <tr key={name}>
                <th scope="row">
                  <code>{name}</code>
                </th>
                <td>
                  <code>{dark}</code>
                </td>
                <td>
                  <code>{light ?? 'Inherits dark value'}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
