// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CreateSkillForm } from "./CreateSkillForm";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

function setValue(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  setter?.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("CreateSkillForm", () => {
  it("submits trimmed name and description and resets inputs on success", async () => {
    const onCreate = vi.fn().mockResolvedValue(undefined);

    await act(async () => {
      root.render(
        <CreateSkillForm
          existingNames={["existing-skill"]}
          onCreate={onCreate}
        />
      );
    });

    const nameInput = container.querySelector<HTMLInputElement>("#create-skill-name")!;
    const descInput = container.querySelector<HTMLTextAreaElement>("#create-skill-description")!;
    const submitBtn = container.querySelector<HTMLButtonElement>("button")!;

    expect(submitBtn.disabled).toBe(true);

    await act(async () => {
      setValue(nameInput, "  my-skill  ");
      setValue(descInput, "  Helps review code  ");
    });

    expect(submitBtn.disabled).toBe(false);

    await act(async () => {
      submitBtn.click();
    });

    expect(onCreate).toHaveBeenCalledWith("my-skill", "Helps review code");
    expect(nameInput.value).toBe("");
    expect(descInput.value).toBe("");
  });

  it("blocks duplicate and invalid names before submitting", async () => {
    const onCreate = vi.fn().mockResolvedValue(undefined);

    await act(async () => {
      root.render(
        <CreateSkillForm
          existingNames={["code-review"]}
          onCreate={onCreate}
        />
      );
    });

    const nameInput = container.querySelector<HTMLInputElement>("#create-skill-name")!;
    const submitBtn = container.querySelector<HTMLButtonElement>("button")!;

    for (const [value, expectedKey] of [
      ["Code-Review", "install.create.errors.duplicate"],
      [".hidden", "install.create.errors.leadingDot"],
      ["nested/skill", "install.create.errors.separator"],
    ] as const) {
      await act(async () => {
        setValue(nameInput, value);
      });
      expect(submitBtn.disabled).toBe(true);
      expect(container.querySelector('[role="alert"]')?.textContent).toBe(expectedKey);
    }

    expect(onCreate).not.toHaveBeenCalled();
  });

  it("keeps entered text and displays an error when creation fails", async () => {
    const onCreate = vi.fn().mockRejectedValue(new Error("Already exists on disk"));

    await act(async () => {
      root.render(<CreateSkillForm onCreate={onCreate} />);
    });

    const nameInput = container.querySelector<HTMLInputElement>("#create-skill-name")!;
    const submitBtn = container.querySelector<HTMLButtonElement>("button")!;

    await act(async () => {
      setValue(nameInput, "fresh-skill");
    });

    await act(async () => {
      submitBtn.click();
    });

    expect(nameInput.value).toBe("fresh-skill");
    expect(container.querySelector('[role="alert"]')?.textContent).toBe("Already exists on disk");
  });
});
