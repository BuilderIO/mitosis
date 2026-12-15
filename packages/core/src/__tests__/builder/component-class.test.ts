import { componentToBuilder } from '@/generators/builder';
import { parseJsx } from '@/parsers/jsx';
import { describe, expect, test } from 'vitest';

const toBlocks = (jsx: string): any[] => {
  const code = `
    import { Fragment, Text, MyCard } from "@components";
    export default function MyComponent(props) {
      return (<Fragment>${jsx}</Fragment>);
    }
  `;
  const json: any = componentToBuilder()({ component: parseJsx(code) });
  return json.data.blocks[0].children;
};

describe('class on component elements', () => {
  test('keeps class on the block, not in the component options', () => {
    const [text] = toBlocks(`<Text text="hi" class="flyout-heading" />`);

    expect(text.properties).toEqual({ class: 'flyout-heading' });
    expect(text.component.options.class).toBeUndefined();
    expect(text.component.options.text).toBe('hi');
  });

  test('treats className like class and merges both', () => {
    const [a, b] = toBlocks(`<Text className="a" /><Text class="x" className="y" />`);

    expect(a.properties).toEqual({ class: 'a' });
    expect(a.component.options.className).toBeUndefined();
    expect(b.properties).toEqual({ class: 'x y' });
  });

  test('leaves components without a class unchanged', () => {
    const [card] = toBlocks(`<MyCard title="t" />`);

    expect(card.properties).toBeUndefined();
    expect(card.component.options.title).toBe('t');
  });

  test('keeps class alongside the link properties of a linked component', () => {
    const [link] = toBlocks(`<Text _tagName="a" _propertiesHref="/x" class="link" />`);

    expect(link.tagName).toBe('a');
    expect(link.properties).toEqual({ href: '/x', class: 'link' });
    expect(link.component.options.class).toBeUndefined();
  });
});
