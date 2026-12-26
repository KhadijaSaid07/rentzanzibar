import { BrowserRouter, Route, Routes } from "react-router-dom";
import { MotionConfig } from "motion/react";
import { AuthProvider } from "./context/AuthContext";
import { CompareProvider } from "./context/CompareContext";
import { LanguageProvider } from "./context/LanguageContext";
import PublicLayout from "./layouts/PublicLayout";
import AboutPage from "./pages/AboutPage";
import BecomeProviderPage from "./pages/BecomeProviderPage";
import CategoryDetailsPage from "./pages/CategoryDetailsPage";
import ComparePage from "./pages/ComparePage";
import ContactPage from "./pages/ContactPage";
import ExplorePage from "./pages/ExplorePage";
import HomePage from "./pages/HomePage";
import HowItWorksPage from "./pages/HowItWorksPage";
import LoginPage from "./pages/LoginPage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import RegisterPage from "./pages/RegisterPage";
import RentalDetailsPage from "./pages/RentalDetailsPage";
import TermsPage from "./pages/TermsPage";

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <AuthProvider>
          <CompareProvider>
            <BrowserRouter>
              <Routes>
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/explore" element={<ExplorePage />} />
                  <Route path="/categories/:slug" element={<CategoryDetailsPage />} />
                  <Route path="/rentals/:id" element={<RentalDetailsPage />} />
                  <Route path="/compare" element={<ComparePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/how-it-works" element={<HowItWorksPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/become-a-provider" element={<BecomeProviderPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/privacy" element={<PrivacyPolicyPage />} />
                  <Route path="/terms" element={<TermsPage />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </CompareProvider>
        </AuthProvider>
      </LanguageProvider>
    </MotionConfig>
  );
}
