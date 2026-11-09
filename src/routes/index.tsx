import type { DocumentHead } from "@qwik.dev/router";
import { component$ } from "@qwik.dev/core";

export default component$(() => {
  return (
    <>
      <h1>Qwik dev server exits on a Qwik error during SSR</h1>
      <p>
        Open each page in a new tab and watch the terminal running{" "}
        <code>npm run dev</code>.
      </p>
      <h2>Bug: the dev server process exits</h2>
      <ul>
        <li>
          <a href="/missing-context/">/missing-context/</a>: useContext without
          a provider throws Q8
        </li>
        <li>
          <a href="/missing-context-catch/">/missing-context-catch/</a>: the
          same, inside a <code>&lt;Catch&gt;</code> that catches it
        </li>
      </ul>
      <h2>Controls: a plain Error, the server keeps running</h2>
      <ul>
        <li>
          <a href="/throw/">/throw/</a>: a component throws{" "}
          <code>new Error()</code>
        </li>
        <li>
          <a href="/catch/">/catch/</a>: the same, inside a{" "}
          <code>&lt;Catch&gt;</code>
        </li>
      </ul>
    </>
  );
});

export const head: DocumentHead = {
  title: "Qwik SSR error repro",
};
