/* global Request, Response */
import assert from "node:assert/strict";
import { before, describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createStaticHandler, isRouteErrorResponse } from "react-router";
import { loadAppModule } from "./load-app.js";

const omittedUser = {
  id: "OBrien_1107",
  created: 1680191382,
  karma: 1,
};

const normalUser = {
  id: "dang",
  created: 1187454947,
  karma: 45047,
  about: "<p>hi</p>",
  submitted: [1, 2, 3],
};

function installUserFetch(payload) {
  const previous = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = input instanceof Request ? input.url : String(input);
    if (!url.includes("/v0/user/")) {
      throw new Error(`Unexpected fetch ${url}`);
    }
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  return () => {
    globalThis.fetch = previous;
  };
}

describe("user pages", { concurrency: 1 }, () => {
  let api;
  let loader;
  let UserPage;
  let handler;

  before(async () => {
    const apiModule = await loadAppModule("app/lib.server/api.ts");
    const routeModule = await loadAppModule("app/routes/user.$username.tsx");
    api = apiModule.api;
    loader = routeModule.loader;
    UserPage = routeModule.default;
    handler = createStaticHandler([
      {
        id: "user",
        path: "/user/:username",
        loader,
        Component: UserPage,
      },
    ]);
  });

  async function queryUser(username) {
    const context = await handler.query(
      new Request(`http://localhost/user/${username}`),
    );
    assert.equal(context instanceof Response, false);
    return context;
  }

  function renderUser(loaderData) {
    return renderToStaticMarkup(createElement(UserPage, { loaderData }));
  }

  test("user JSON without submitted parses and renders 200", async () => {
    const restore = installUserFetch(omittedUser);
    try {
      const result = await api.get_user(omittedUser.id);
      assert.ok(result);
      assert.equal(result.user.id, omittedUser.id);
      assert.deepEqual(result.user.submitted, []);

      const context = await queryUser(omittedUser.id);
      assert.equal(context.statusCode, 200);
      assert.equal(context.errors, null);
      const html = renderUser(context.loaderData.user);
      assert.match(html, /user: OBrien_1107/);
      assert.match(html, /created: March 30, 2023/);
      assert.match(html, /karma: 1/);
    } finally {
      restore();
    }
  });

  test("missing user JSON null returns 404", async () => {
    const restore = installUserFetch(null);
    try {
      const result = await api.get_user("nonexistent_user_zzzxxyy");
      assert.equal(result, null);

      const context = await queryUser("nonexistent_user_zzzxxyy");
      assert.equal(context.statusCode, 404);
      const error = Object.values(context.errors ?? {})[0];
      assert.equal(isRouteErrorResponse(error), true);
      assert.equal(error.status, 404);
      assert.notEqual(error.status, 500);
      assert.equal(error.data, "User not found");
    } finally {
      restore();
    }
  });

  test("user JSON with submitted parses and renders 200", async () => {
    const restore = installUserFetch(normalUser);
    try {
      const result = await api.get_user(normalUser.id);
      assert.ok(result);
      assert.deepEqual(result.user.submitted, [1, 2, 3]);
      assert.equal(result.user.about, "<p>hi</p>");

      const context = await queryUser(normalUser.id);
      assert.equal(context.statusCode, 200);
      assert.equal(context.errors, null);
      const html = renderUser(context.loaderData.user);
      assert.match(html, /user: dang/);
      assert.match(html, /created: August 18, 2007/);
      assert.match(html, /karma: 45047/);
      assert.match(html, /<p>hi<\/p>/);
    } finally {
      restore();
    }
  });
});
