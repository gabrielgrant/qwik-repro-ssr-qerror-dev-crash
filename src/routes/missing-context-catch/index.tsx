import { $, Catch, component$ } from "@qwik.dev/core";
import { ThemeName } from "../../components/missing-context";

export default component$(() => {
  return (
    <>
      <h1>useContext without a provider, inside a Catch</h1>
      <Catch
        fallback$={$((error) => (
          <p id="fallback">Caught: {error.message}</p>
        ))}
      >
        <ThemeName />
      </Catch>
    </>
  );
});
