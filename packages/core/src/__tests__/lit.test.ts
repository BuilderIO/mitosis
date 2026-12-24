import { componentToLit } from '../generators/lit';
import { parseJsx } from '../parsers/jsx';
import { parseSvelte } from '../parsers/svelte';
import { runTestsForTarget } from './test-generator';

describe('Lit', () => {
  runTestsForTarget({ options: {}, target: 'lit', generator: componentToLit });

  describe('class', () => {
    test('binding from a Svelte component', async () => {
      const component = await parseSvelte(
        `<script>
          let className = 'foo';
        </script>
        <div class={className}><slot /></div>`,
        'MyComponent',
      );

      expect(componentToLit()({ component })).toContain(
        '<div class="${`${this.className}`}"><my-slot></my-slot></div>',
      );
    });

    test.each([
      ['static', '<div class="foo" />', 'class="foo"'],
      ['binding', '<div class={props.foo} />', 'class="${this.foo}"'],
      ['binding with spaces', '<div class={`foo ${props.bar}`} />', 'class="${`foo ${this.bar}`}"'],
      [
        'static and binding',
        '<div class="foo" className={props.bar} />',
        'class="foo ${this.bar}"',
      ],
      [
        'binding with double quotes',
        '<div class={props.foo ? "[&>p]:m-0 bar" : ""} />',
        'class=${this.foo ? "[&>p]:m-0 bar" : ""}',
      ],
      [
        'static and binding with double quotes',
        '<div class="foo" className={props.bar ? "[&>p]:m-0 bar" : ""} />',
        'class=${`foo ${this.bar ? "[&>p]:m-0 bar" : ""}`}',
      ],
      ['static with css', `<div class="foo" css={{ color: 'red' }} />`, 'class="foo div"'],
    ])('%s', (_name, jsx, expected) => {
      const component = parseJsx(`export default function MyComponent(props) { return ${jsx}; }`);

      expect(componentToLit()({ component })).toContain(expected);
    });
  });
});
