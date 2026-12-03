import Providers from "./Providers";
import ClientLayout from "./ClientLayout";
import "../index.css";

export const metadata = {
  title: "VCT Dashboard",
  description: "Valorant Champions Tour Tracker",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" suppressHydrationWarning>
      <body>
        <Providers>
          <ClientLayout>{children}</ClientLayout>
        </Providers>
      </body>
    </html>
  );
}