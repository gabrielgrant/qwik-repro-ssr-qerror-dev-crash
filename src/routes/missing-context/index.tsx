import { component$ } from "@qwik.dev/core";
import { ThemeName } from "../../components/missing-context";

export default component$(() => {
  return (
    <>
      <h1>useContext without a provider</h1>
      <ThemeName />
    </>
  );
});
