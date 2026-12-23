"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function BusinessSetupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [businessType, setBusinessType] = useState("independent_tailor");
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function createBusiness(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, businessType }),
      });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        setErrorMessage(result.error || "We could not create your business.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setErrorMessage("We could not reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="business-setup-form" onSubmit={createBusiness}>
      <label htmlFor="business-name">Business name</label>
      <input
        id="business-name"
        name="businessName"
        autoComplete="organization"
        maxLength={100}
        required
        minLength={2}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />

      <label htmlFor="business-type">Business type</label>
      <select
        id="business-type"
        name="businessType"
        value={businessType}
        onChange={(event) => setBusinessType(event.target.value)}
      >
        <option value="independent_tailor">Independent tailor</option>
        <option value="tailoring_shop">Tailoring shop</option>
        <option value="fashion_house">Fashion house</option>
      </select>

      {errorMessage && (
        <p className="auth-error" role="alert">
          {errorMessage}
        </p>
      )}
      <button className="google-sign-in-button" type="submit" disabled={pending}>
        {pending ? "Creating workspace..." : "Create workspace"}
      </button>
    </form>
  );
}
