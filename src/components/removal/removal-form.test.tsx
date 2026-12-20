import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import messages from "../../../messages/ca.json";
import { RemovalForm } from "./removal-form";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

afterEach(() => {
  vi.restoreAllMocks();
});

function renderForm() {
  return render(
    <NextIntlClientProvider locale="ca" messages={messages}>
      <RemovalForm />
    </NextIntlClientProvider>,
  );
}

describe("RemovalForm", () => {
  it("muestra errores claros cuando faltan campos obligatorios", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("button", { name: messages.removal.submit }));

    expect(screen.getByText(messages.removal.errorUrl)).toBeInTheDocument();
    expect(screen.getByText(messages.removal.errorReason)).toBeInTheDocument();
  });

  it("envía a la API con clientRequestId y limpia el formulario cuando responde OK", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ id: "rem_1", created: true }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const user = userEvent.setup();
    renderForm();

    const refInput = screen.getByLabelText(messages.removal.urlLabel);
    const reasonInput = screen.getByLabelText(messages.removal.reasonLabel);

    await user.type(refInput, "https://seu.exemple.cat/document/42");
    await user.type(reasonInput, "L’enllaç porta a un document antic que ja no existeix.");
    await user.click(screen.getByRole("button", { name: messages.removal.submit }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/removal-requests");
    const parsedBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(typeof parsedBody.clientRequestId).toBe("string");
    expect(parsedBody.reference).toBe("https://seu.exemple.cat/document/42");

    await waitFor(() => {
      expect(refInput).toHaveValue("");
      expect(reasonInput).toHaveValue("");
    });
  });
});
