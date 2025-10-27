import "./globals.css";
export const metadata = { title: "Health App", description: "Simple health tracker" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body style={{ background: "#fff", color: "#111", margin: 0 }}>{children}</body>
    </html>
  );
}
