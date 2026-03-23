import "./globals.css";

export const metadata = {
  title: "Word Landscape",
  description: "Semantic Mapping App",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      {/* ignore-hydration-warning はブラウザ拡張機能によるエラーを防ぎます */}
      <body suppressHydrationWarning={true}>
        {children}
      </body>
    </html>
  );
}
