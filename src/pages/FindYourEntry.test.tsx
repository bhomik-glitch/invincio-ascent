import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import data from "@/data/quiz.json";
import FindYourEntry from "./FindYourEntry";

const sendLead = vi.fn().mockResolvedValue(undefined);
vi.mock("@/lib/lead", () => ({ sendLead: (...a: unknown[]) => sendLead(...a) }));

const click = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));

describe("Find Your Entry quiz", () => {
  it("has a result for every answer combination", () => {
    expect(Object.keys(data.keys)).toHaveLength(5 * 2 * 7 * 6 * 5);
    for (const [, matches] of data.results) for (const [slug] of matches as [string, number][]) expect(data.entries).toHaveProperty(slug);
  });

  it("locks matches after the third until name and phone are sent", async () => {
    render(<HelmetProvider><MemoryRouter><FindYourEntry /></MemoryRouter></HelmetProvider>);
    for (const [option, next] of [[/17–19/, /next/i], [/^Male/, /next/i], [/Class 12 \(PCM\)/, /next/i], [/not sure/, /next/i], [/Any Force/, /see my entries/i]]) {
      click(option);
      click(next);
    }
    const locked = screen.getAllByText("Locked entry").length;
    expect(locked).toBeGreaterThan(0);
    expect(screen.getAllByRole("listitem")).toHaveLength(3 + locked);

    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Test Student" } });
    fireEvent.change(screen.getByLabelText("Phone number"), { target: { value: "9999999999" } });
    click(/show my matches/i);

    expect(await screen.findByRole("status")).toBeTruthy();
    expect(screen.queryByText("Locked entry")).toBeNull();
    expect(sendLead).toHaveBeenCalledWith(expect.stringContaining("Class 12 (PCM)"), "Test Student", "9999999999");
  });
});
