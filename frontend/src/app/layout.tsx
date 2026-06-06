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
      <body className="bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100">
        <Providers>
          <ClientLayout>{children}</ClientLayout>
        </Providers>
      </body>
    </html>
  );
}