import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import SocialSidebar from "./SocialSidebar";
import WelcomePopup from "./WelcomePopup";
import WhatsAppChat from "./WhatsAppChat";

const Layout = () => {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen bg-background flex flex-col pt-16 overflow-x-hidden w-full">
      <Navbar />
      <SocialSidebar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <WhatsAppChat />
      {/* The quiz is a lead funnel: nothing may cover it. */}
      {pathname !== "/find-your-entry" && <WelcomePopup />}
    </div>
  );
};

export default Layout;
