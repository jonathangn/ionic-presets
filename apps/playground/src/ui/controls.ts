export interface FieldOptions {
  label: string;
  value: string;
  testId?: string;
  type?: "text" | "number" | "color" | "range";
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  description?: string;
}

export function field(options: FieldOptions): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "field";

  const label = document.createElement("label");
  label.className = "field-label";
  const inputId = `f-${Math.random().toString(36).slice(2, 10)}`;
  label.htmlFor = inputId;
  label.textContent = options.label;
  wrapper.appendChild(label);

  const controls = document.createElement("div");
  controls.className = "field-controls";

  if (options.type === "range") {
    const range = document.createElement("input");
    range.type = "range";
    range.min = String(options.min ?? 0);
    range.max = String(options.max ?? 100);
    range.step = String(options.step ?? 1);
    range.value = options.value;
    range.id = inputId;
    range.dataset["role"] = "range";
    range.setAttribute("aria-label", `${options.label}`);
    controls.appendChild(range);

    const number = document.createElement("input");
    number.type = "number";
    number.className = "numeric";
    number.min = String(options.min ?? 0);
    number.max = String(options.max ?? 100);
    number.step = String(options.step ?? 1);
    number.value = options.value;
    number.dataset["role"] = "number";
    number.setAttribute("aria-label", `${options.label} value`);
    controls.appendChild(number);

    if (options.unit) {
      const unit = document.createElement("span");
      unit.className = "unit";
      unit.textContent = options.unit;
      controls.appendChild(unit);
    }
  } else {
    const input = document.createElement("input");
    input.type = options.type ?? "text";
    input.value = options.value;
    input.id = inputId;
    input.dataset["role"] = "value";
    if (options.testId) {
      input.dataset["testid"] = options.testId;
    }
    controls.appendChild(input);
  }

  if (options.testId) {
    wrapper.dataset["testid"] = `${options.testId}-field`;
  }
  wrapper.appendChild(controls);

  if (options.description) {
    const help = document.createElement("p");
    help.className = "help";
    help.textContent = options.description;
    wrapper.appendChild(help);
  }

  return wrapper;
}

export function colorField(options: FieldOptions): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "field";

  const label = document.createElement("label");
  label.className = "field-label";
  const inputId = `c-${Math.random().toString(36).slice(2, 10)}`;
  label.htmlFor = inputId;
  label.textContent = options.label;
  wrapper.appendChild(label);

  const controls = document.createElement("div");
  controls.className = "field-controls";

  const color = document.createElement("input");
  color.type = "color";
  color.value = options.value;
  color.dataset["role"] = "color";
  color.setAttribute("aria-label", `${options.label} color picker`);
  color.id = `${inputId}-picker`;
  if (options.testId) {
    color.dataset["testid"] = `${options.testId}-picker`;
  }
  controls.appendChild(color);

  const hex = document.createElement("input");
  hex.type = "text";
  hex.className = "hex";
  hex.value = options.value;
  hex.id = inputId;
  hex.pattern = "^#[0-9a-f]{6}$";
  hex.dataset["role"] = "hex";
  if (options.testId) {
    hex.dataset["testid"] = options.testId;
  }
  controls.appendChild(hex);

  wrapper.appendChild(controls);
  return wrapper;
}

export function selectField(
  labelText: string,
  options: { value: string; label: string }[],
  selected: string,
  onChange: (value: string) => void,
): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "field";
  const label = document.createElement("label");
  label.className = "field-label";
  label.textContent = labelText;
  wrapper.appendChild(label);
  const select = document.createElement("select");
  const selectId = `s-${Math.random().toString(36).slice(2, 10)}`;
  select.id = selectId;
  label.htmlFor = selectId;
  for (const option of options) {
    const element = document.createElement("option");
    element.value = option.value;
    element.textContent = option.label;
    select.appendChild(element);
  }
  select.value = selected;
  select.addEventListener("change", () => onChange(select.value));
  wrapper.appendChild(select);
  return wrapper;
}

export function button(
  text: string,
  onClick: () => void,
  options: { testId?: string; variant?: "primary" | "ghost" | "danger" } = {},
): HTMLButtonElement {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = text;
  element.className = `btn btn-${options.variant ?? "ghost"}`;
  if (options.testId) {
    element.dataset["testid"] = options.testId;
  }
  element.addEventListener("click", onClick);
  return element;
}

export function section(title: string, content: HTMLElement[], testId?: string): HTMLElement {
  const element = document.createElement("section");
  element.className = "section";
  if (testId) {
    element.dataset["testid"] = testId;
  }
  const heading = document.createElement("h2");
  heading.textContent = title;
  element.appendChild(heading);
  for (const child of content) {
    element.appendChild(child);
  }
  return element;
}

export function showError(container: HTMLElement, message: string | null): void {
  const existing = container.querySelector(".error");
  if (!message) {
    existing?.remove();
    return;
  }
  if (existing) {
    existing.textContent = message;
    return;
  }
  const element = document.createElement("p");
  element.className = "error";
  element.setAttribute("role", "alert");
  element.textContent = message;
  container.appendChild(element);
}
