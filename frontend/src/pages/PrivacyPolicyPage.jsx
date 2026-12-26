import PageTransition from "../components/PageTransition";

export default function PrivacyPolicyPage() {
  return (
    <PageTransition>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-5">
        <h1 className="font-display text-3xl font-semibold text-[#183B3A]">
          Privacy Policy
        </h1>
        <p className="text-sm text-[#5F666C] leading-relaxed">
          RentZanzibar collects only the information required to verify providers,
          process rental requests, and maintain platform security.
        </p>
        <ul className="space-y-3 text-sm text-[#303438] list-disc pl-5">
          <li>Identity and business verification documents are restricted to the submitting provider and authorized platform administrators.</li>
          <li>Exact street addresses of listed properties and providers are never published on public marketplace pages.</li>
          <li>RentZanzibar never stores payment card numbers, CVV codes, or payment passwords.</li>
          <li>Passwords are securely hashed and authentication tokens are invalidated on logout.</li>
        </ul>
      </div>
    </PageTransition>
  );
}
