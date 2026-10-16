/**
 * ⚠️ CODE GÉNÉRÉ — NE PAS MODIFIER DANS L'ÉDITEUR APPS SCRIPT
 * Source : github.com/pingouinos/myassistant (packages/projects)
 * Build   : 6d47349 — 2026-10-16T12:18:31.530Z
 */
var BUILD_INFO = { sha: '6d47349', date: '2026-10-16T12:18:31.530Z' };
"use strict";
var App = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/main.ts
  var main_exports = {};
  __export(main_exports, {
    doGet: () => doGet
  });

  // src/ui/index.html
  var ui_default = '<!DOCTYPE html>\n<html>\n  <head>\n    <base target="_top">\n    <style>\n      body { font-family: system-ui, sans-serif; margin: 0; padding: 32px 16px; background: #f4f5f7; color: #172b4d; }\n      main { max-width: 560px; margin: 0 auto; }\n      small { color: #6b778c; }\n    </style>\n  </head>\n  <body>\n    <main>\n      <h1>MyAssistant Projects</h1>\n      <p>Backlog et planning r\xE9unis par projet. En construction.</p>\n      <small>Build __BUILD__</small>\n    </main>\n  </body>\n</html>\n';

  // src/main.ts
  function doGet() {
    const page = String(ui_default).replace("__BUILD__", BUILD_INFO.sha);
    return HtmlService.createHtmlOutput(page).setTitle("MyAssistant-Projects").addMetaTag("viewport", "width=device-width, initial-scale=1").setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  return __toCommonJS(main_exports);
})();
function doGet(e) { return App.doGet(e); }
function version() { return BUILD_INFO; }
