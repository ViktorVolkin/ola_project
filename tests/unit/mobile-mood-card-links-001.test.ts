import {readFileSync} from "node:fs";
import {describe, expect, it} from "vitest";

const read = (file: string) => readFileSync(file, "utf8");
describe("mood flex minimum and slider contract", () => {
  it("keeps the rail minimum more specific than the shared slider minimum", () => {
    const mood = read("src/components/widgets/HomeBlocks/HomeMoodBlock/HomeMood.module.css");
    const slider = read("src/components/shared/Slider/Slider.module.css");
    expect(slider).toMatch(/\.slider\s*\{[^}]*min-width:\s*0/);
    expect(mood).toMatch(/\.mood\s*>\s*\.moodRail\s*\{[^}]*min-width:\s*min\(100%,\s*700px\)/);
    expect(mood).toMatch(/\.moodIntro\s*\{[^}]*min-width:\s*min\(100%,\s*280px\)/);
    const component = read("src/components/widgets/HomeBlocks/HomeMoodBlock/HomeMoodBlock.tsx");
    expect(component).toContain("slidesPerView={1.2}");
    expect(component).toContain("pagination={{ clickable: true, enabled: true }}");
  });
});
