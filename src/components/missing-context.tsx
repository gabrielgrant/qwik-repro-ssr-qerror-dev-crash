import { component$, createContextId, useContext } from "@qwik.dev/core";

// No component calls useContextProvider(ThemeContext), so useContext throws Q8.
export const ThemeContext = createContextId<{ name: string }>("theme");

export const ThemeName = component$(() => {
  const theme = useContext(ThemeContext);
  return <p>Theme: {theme.name}</p>;
});
