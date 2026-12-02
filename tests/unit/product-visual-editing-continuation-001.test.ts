import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import type {VisualEditingOptions} from "@sanity/visual-editing";
const state = vi.hoisted(() => ({path: "/en/catalog", search: "category=bouquets&page=2", effects: [] as (() => unknown)[], dependencies: [] as unknown[][], options: null as VisualEditingOptions | null, push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), disable: vi.fn()}));
vi.mock("react", () => ({useEffect: (fn: () => unknown, deps: unknown[]) => {state.effects.push(fn); state.dependencies.push(deps);}, useRef: () => ({current: undefined})}));
vi.mock("next/navigation", () => ({usePathname: () => state.path, useSearchParams: () => new URLSearchParams(state.search), useRouter: () => ({push: state.push, replace: state.replace, back: state.back, refresh: state.refresh})}));
vi.mock("@sanity/visual-editing", () => ({enableVisualEditing: (options: VisualEditingOptions) => {state.options = options; return state.disable;}}));
import {HomeVisualEditing} from "@/components/widgets/HomeBlocks/HomeCommon/HomeVisualEditing";
const origin = "https://preview.example.test";
beforeEach(() => {
  vi.clearAllMocks(); state.options = null; state.effects = []; state.dependencies = []; state.path = "/en/catalog"; state.search = "category=bouquets&page=2";
  vi.stubGlobal("location", {origin, href: origin + state.path + "?" + state.search});
  vi.stubGlobal("window", {addEventListener: vi.fn(), removeEventListener: vi.fn(), matchMedia: () => ({matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn()})});
  vi.stubGlobal("document", {body: {}, querySelectorAll: () => []});
  vi.stubGlobal("MutationObserver", class {observe() {} disconnect() {}});
});
afterEach(() => {vi.unstubAllGlobals();});
describe("guarded native SDK catalogue/product history", () => {
  it.each(["/en/catalog", "/ru/catalog/rose", "/sr/catalog/rose"])("initializes %s, tracks filter-only navigation and cleans up", path => {
    state.path = path; HomeVisualEditing(); const cleanup = state.effects[0]();
    const listener = vi.fn(); state.options!.history!.subscribe(listener);
    expect(listener).toHaveBeenCalledWith({type: "push", url: location.href});
    expect(state.dependencies[1]).toEqual([path, state.search]);
    vi.stubGlobal("location", {origin, href: origin + "/en/catalog?category=gifts&page=3"});
    state.effects[1]();
    expect(listener).toHaveBeenLastCalledWith({type: "push", url: location.href});
    vi.stubGlobal("location", {origin, href: origin + "/en/catalog?draft=true"});
    listener.mockClear(); state.effects[1](); expect(listener).not.toHaveBeenCalled();
    expect(cleanup).toBeTypeOf("function"); if (typeof cleanup === "function") cleanup(); expect(state.disable).toHaveBeenCalledOnce();
  });
  it("keeps validated filter/page/language/product pop destinations and native refresh, never arbitrary back", async () => {
    vi.useFakeTimers();
    try {
      HomeVisualEditing(); const cleanup = state.effects[0](); const update = state.options!.history!.update;
      update({type: "push", url: "/ru/catalog/rose"}); expect(state.push).toHaveBeenLastCalledWith("/ru/catalog/rose");
      update({type: "pop", url: "/sr/catalog?category=gifts&sort=newest&page=3"}); expect(state.replace).toHaveBeenLastCalledWith("/sr/catalog?category=gifts&sort=newest&page=3");
      state.push.mockClear(); state.replace.mockClear();
      for (const url of ["//evil.test/en/catalog", origin + "/en/catalog/../about", "/en/catalog/rose?draft=true", "/en/catalog?page=2&page=3"]) update({type: "pop", url});
      expect(state.push).not.toHaveBeenCalled(); expect(state.replace).not.toHaveBeenCalled(); expect(state.back).not.toHaveBeenCalled();
      const refresh = state.options!.refresh!({source: "manual", livePreviewEnabled: false});
      await vi.runAllTimersAsync(); await refresh; expect(state.refresh).toHaveBeenCalledOnce();
      if (typeof cleanup === "function") cleanup();
    } finally {vi.useRealTimers();}
  });
});
