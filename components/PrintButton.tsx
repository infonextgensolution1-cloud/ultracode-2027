"use client";
export default function PrintButton() {
  return <button type="button" className="button button-orange" onClick={() => window.print()}>Print / Save as PDF</button>;
}
