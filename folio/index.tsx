import { createContext, isValidElement, type ComponentChildren, type ComponentType } from "preact";
import { useContext } from "preact/hooks";

export interface Page {
  path: string;
  title: string;
  description?: string;
  body: ComponentChildren;
}

export interface Site {
  pages: Page[];
  lang?: string;
  description?: string;
  style?: string;
  head?: ComponentChildren;
  layout?: ComponentType<{ path: string; children: ComponentChildren }>;
}

/** @internal One registry per rendered document. */
export const Islands = createContext<Map<string, number> | null>(null);

/** Wrap a default export to hydrate just this component in the browser. */
export function island<P extends object>(meta: ImportMeta, Component: ComponentType<P>): ComponentType<P> {
  if (process.browser) return Component;
  return function Island(props: P) {
    const modules = useContext(Islands);
    if (!modules) throw new Error("An island must be rendered inside a page, outside other islands");
    const id = modules.getOrInsert(meta.path, modules.size);
    const data = JSON.stringify(props, (key, value) => {
      if (
        value === null ||
        typeof value === "string" ||
        typeof value === "boolean" ||
        Number.isFinite(value) ||
        Array.isArray(value) ||
        (typeof value === "object" &&
          !isValidElement(value) &&
          Object.getPrototypeOf(value) === Object.prototype)
      ) {
        return value;
      }
      throw new TypeError(`${meta.file}: island prop "${key}" must be JSON data`);
    });
    return (
      <div data-island={id} data-props={data}>
        <Islands.Provider value={null}>
          <Component {...JSON.parse(data)} />
        </Islands.Provider>
      </div>
    );
  };
}
