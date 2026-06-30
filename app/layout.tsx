import "./globals.css";

export const metadata = {
  title: "면접 준비 플랫폼",
  description: "대학별 기출 기반 면접 예상문제 · 답변 · 피드백 관리"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
