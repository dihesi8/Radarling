"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="wrap" style={{ padding: "80px 14px", textAlign: "center" }}>
      <h1 style={{ fontSize: 28 }}>Something went off course</h1>
      <p className="note">The radar hit a snag. Try again in a moment.</p>
      <div className="btnrow"><button className="chip primary" onClick={reset}>Try again</button></div>
    </main>
  );
}
