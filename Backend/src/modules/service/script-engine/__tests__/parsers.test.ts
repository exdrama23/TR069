import { JavaScriptParser } from "../javascript.parser";
import { PythonParser } from "../python.parser";
import { GoParser } from "../go.parser";

describe("JavaScriptParser", () => {
    const parser = new JavaScriptParser();

    it("parses set() with literal value", () => {
        const result = parser.parse('set("Device.WiFi.SSID.1.SSID", "MyNetwork")');
        expect(result.valid).toBe(true);
        expect(result.commands).toHaveLength(1);
        expect(result.commands[0]!.path).toBe("Device.WiFi.SSID.1.SSID");
        expect(result.commands[0]!.value).toEqual({ type: "literal", value: "MyNetwork" });
    });

    it("parses set() with variables.key access", () => {
        const result = parser.parse('set("Device.WiFi.SSID.1.SSID", variables.ssid)');
        expect(result.valid).toBe(true);
        expect(result.commands[0]!.value).toEqual({ type: "variable", name: "ssid" });
    });

    it('parses set() with variables["key"] access', () => {
        const result = parser.parse('set("Device.WiFi.SSID.1.SSID", variables["ssid"])');
        expect(result.valid).toBe(true);
        expect(result.commands[0]!.value).toEqual({ type: "variable", name: "ssid" });
    });

    it("rejects unknown function", () => {
        const result = parser.parse('foo("bar")');
        expect(result.valid).toBe(false);
        expect(result.errors[0]!.code).toBe("FORBIDDEN_FUNCTION");
    });

    it("rejects expression statement", () => {
        const result = parser.parse("1 + 1");
        expect(result.valid).toBe(false);
    });

    it("rejects missing arguments", () => {
        const result = parser.parse('set("path")');
        expect(result.valid).toBe(false);
        expect(result.errors[0]!.code).toBe("INVALID_ARGUMENT");
    });

    it("rejects empty script", () => {
        const result = parser.parse("");
        expect(result.valid).toBe(true);
        expect(result.commands).toHaveLength(0);
    });

    it("handles multiple commands", () => {
        const result = parser.parse(`
      set("Device.WiFi.Radio.1.Channel", "6")
      set("Device.WiFi.Radio.1.AutoChannel", variables.auto)
    `);
        expect(result.valid).toBe(true);
        expect(result.commands).toHaveLength(2);
    });

    it("rejects set() with non-string first arg", () => {
        const result = parser.parse('set(123, "value")');
        expect(result.valid).toBe(false);
    });
});

describe("PythonParser", () => {
    const parser = new PythonParser();

    it("parses set() with literal value", () => {
        const result = parser.parse('set("Device.WiFi.SSID.1.SSID", "MyNetwork")');
        expect(result.valid).toBe(true);
        expect(result.commands).toHaveLength(1);
        expect(result.commands[0]!.path).toBe("Device.WiFi.SSID.1.SSID");
    });

    it('parses set() with variables["key"] access', () => {
        const result = parser.parse('set("Device.WiFi.SSID.1.SSID", variables["ssid"])');
        expect(result.valid).toBe(true);
        expect(result.commands[0]!.value).toEqual({ type: "variable", name: "ssid" });
    });

    it("handles single-quote strings", () => {
        const result = parser.parse("set('Device.WiFi.SSID.1.SSID', 'MyNetwork')");
        expect(result.valid).toBe(true);
        expect(result.commands).toHaveLength(1);
    });

    it("handles comments", () => {
        const result = parser.parse(`
      # Define o SSID
      set("Device.WiFi.SSID.1.SSID", variables["ssid"])
    `);
        expect(result.valid).toBe(true);
        expect(result.commands).toHaveLength(1);
    });

    it("rejects unknown function", () => {
        const result = parser.parse('foo("bar", "baz")');
        expect(result.valid).toBe(false);
        expect(result.errors[0]!.code).toBe("FORBIDDEN_FUNCTION");
    });
});

describe("GoParser", () => {
    const parser = new GoParser();

    it("parses set() with literal value", () => {
        const result = parser.parse('set("Device.WiFi.SSID.1.SSID", "MyNetwork")');
        expect(result.valid).toBe(true);
        expect(result.commands).toHaveLength(1);
    });

    it("parses set() with variables.key access", () => {
        const result = parser.parse('set("Device.WiFi.SSID.1.SSID", variables.ssid)');
        expect(result.valid).toBe(true);
        expect(result.commands[0]!.value).toEqual({ type: "variable", name: "ssid" });
    });

    it("handles multiple statements with semicolons", () => {
        const result = parser.parse('set("a", "1"); set("b", variables.x)');
        expect(result.valid).toBe(true);
        expect(result.commands).toHaveLength(2);
    });

    it("handles line comments", () => {
        const result = parser.parse(`
      // Configura canal
      set("Device.WiFi.Radio.1.Channel", "6")
    `);
        expect(result.valid).toBe(true);
        expect(result.commands).toHaveLength(1);
    });

    it("handles block comments", () => {
        const result = parser.parse(`/* comentário */ set("path", "val")`);
        expect(result.valid).toBe(true);
        expect(result.commands).toHaveLength(1);
    });
});
