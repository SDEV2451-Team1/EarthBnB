import Navbar from "./Navbar";
import DrawerLayout from "./DrawerLayout";

export default function MainLayout({ children, sidebar = null, title = "" }) {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      <div className="flex-1 flex flex-col">
        {sidebar ? (
          <DrawerLayout
            sidebar={
              /* makes the sidebar content "sticky" when scrolling down */
              <div className="lg:sticky lg:top-4 flex flex-col gap-5">
                {sidebar}
              </div>
            }
            title={title}
          >
            <main className="w-full max-w-6xl flex flex-1 flex-col mx-auto px-4 mt-6 gap-6">{children}</main>
          </DrawerLayout>
        ) : (
          <main className="w-full max-w-6xl flex flex-1 flex-col mx-auto px-4 mt-6 gap-6">{children}</main>
        )}
      </div>
    </div>
  );
}
