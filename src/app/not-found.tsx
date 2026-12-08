import Link from "next/link";
export default function NotFound() {
  return (
    <main className="wrap" style={{ padding: "80px 14px", textAlign: "center" }}>
      <h1 style={{ fontSize: 28 }}>Nothing on the radar here</h1>
      <p className="note">That page does not exist.</p>
      <div className="btnrow"><Link href="/" className="chip primary">Back to the scout</Link></div>
    </main>
  );
}
