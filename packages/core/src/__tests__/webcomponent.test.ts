import { parseJsx } from '..';
import { componentToCustomElement, componentToHtml } from '../generators/html';
import { runTestsForTarget } from './test-generator';

import shadowDom from './data/blocks/shadow-dom.raw.tsx?raw';

describe('webcomponent', () => {
  const generator = componentToCustomElement;

  runTestsForTarget({ options: {}, target: 'webcomponent', generator });

  test('Shadow DOM', () => {
    const component = parseJsx(shadowDom);
    const html = generator()({ component });
    expect(html).toMatchSnapshot();
  });

  describe('event handlers passed by reference', () => {
    const component = parseJsx(`
      import { useStore } from '@builder.io/mitosis';

      export default function MyComponent(props) {
        const state = useStore({
          handler(event) {
            console.log(event);
          },
        });

        return (
          <div>
            <button onClick={state.handler}>State</button>
            <button onClick={props.onClick}>Prop</button>
            <button onClick={() => state.handler()}>Inline</button>
          </div>
        );
      }
    `);

    test('webcomponent', () => {
      const output = componentToCustomElement({ prettier: false })({ component });

      expect(output).toContain('this.state.handler(event)');
      expect(output).toContain('this.props.onClick(event)');
      // inline arrow functions keep their own arguments
      expect(output).toContain('this.state.handler()');
    });

    test('html', () => {
      const output = componentToHtml({ prettier: false })({ component });

      expect(output).toContain('state.handler(event)');
      expect(output).toContain('props.onClick(event)');
      expect(output).toContain('state.handler()');
    });
  });
});
