const { TextDecoder, TextEncoder } = require("util");
global.TextDecoder = TextDecoder;
global.TextEncoder = TextEncoder;
const { createPersonalDataPdf } = require("./createPersonalDataPdf");

test("creates a paginated PDF containing the exported data", () => {
  const pdf = createPersonalDataPdf({
    exportedAt: "2026-12-16T12:00:00.000Z",
    account: { name: "Test User" },
    dietPlans: Array.from({ length: 80 }, (_, index) => ({
      planNumber: index + 1,
      notes: "Saved plan entry",
    })),
  });

  const output = pdf.output();
  expect(output).toMatch(/^%PDF-/);
  expect(output).toContain("(Name: Test User)");
  expect(output).toContain("(Plan Number: 1)");
  expect(output).not.toContain('{"name":');
  expect(pdf.getNumberOfPages()).toBeGreaterThan(1);
});
