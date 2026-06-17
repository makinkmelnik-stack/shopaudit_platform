import { describe, it, expect } from "vitest";
import { isPrivateHost } from "../src/lib/urlGuard";

describe("isPrivateHost (SSRF guard)", () => {
  it("blocks loopback and unspecified addresses", () => {
    expect(isPrivateHost("localhost")).toBe(true);
    expect(isPrivateHost("127.0.0.1")).toBe(true);
    expect(isPrivateHost("127.1.2.3")).toBe(true);
    expect(isPrivateHost("0.0.0.0")).toBe(true);
    expect(isPrivateHost("[::1]")).toBe(true);
  });

  it("blocks private and link-local IPv4 ranges", () => {
    expect(isPrivateHost("10.0.0.5")).toBe(true);
    expect(isPrivateHost("192.168.1.1")).toBe(true);
    expect(isPrivateHost("172.16.0.1")).toBe(true);
    expect(isPrivateHost("172.31.255.255")).toBe(true);
    expect(isPrivateHost("169.254.169.254")).toBe(true); // cloud metadata
  });

  it("blocks internal-only TLDs and IPv6 private literals", () => {
    expect(isPrivateHost("db.local")).toBe(true);
    expect(isPrivateHost("api.internal")).toBe(true);
    expect(isPrivateHost("[fd00::1]")).toBe(true);
    expect(isPrivateHost("[fe80::1]")).toBe(true);
  });

  it("allows public hosts", () => {
    expect(isPrivateHost("example.com")).toBe(false);
    expect(isPrivateHost("rozetka.com.ua")).toBe(false);
    expect(isPrivateHost("8.8.8.8")).toBe(false);
    expect(isPrivateHost("172.32.0.1")).toBe(false); // just outside 172.16/12
    expect(isPrivateHost("10x.example.com")).toBe(false);
  });
});
