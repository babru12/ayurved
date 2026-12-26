import PolicyPage from '@/components/common/PolicyPage';

const sections = [
    {
        title: 'Information we collect',
        body: 'We collect information you provide when you create or update an account, save an address, contact us, or place an order. This can include your name, email address, phone number, delivery address, profile photo, and order details. If you sign in with Google, we receive the basic account information Google shares with your permission. Our systems also receive technical information needed to keep the site secure and working, such as session and request logs.',
    },
    {
        title: 'How we use information',
        body: 'We use information to create and protect accounts, provide the shopping service, save your cart and addresses, process orders and delivery, respond to questions, prevent misuse, and meet legal or accounting requirements. We will use your contact details for promotional messages only where you have agreed or where applicable law permits; you can ask us to stop those messages.',
    },
    {
        title: 'When information is shared',
        body: 'We share only what is reasonably needed with service providers that help operate the site, authenticate accounts, process payments when available, deliver orders, provide customer support, or meet legal requirements. These providers must handle information for the services they provide. We do not sell personal information to advertisers.',
    },
    {
        title: 'Cookies, cart, and wishlist',
        body: 'Essential session cookies keep sign-in and site requests working. Your cart is stored on our server and linked to your account. Wishlist items are currently saved in your browser storage, so they may not appear on another device and can be cleared when browser data is removed. Google sign-in also relies on the session needed to complete authentication.',
    },
    {
        title: 'Retention and security',
        body: 'We keep personal information for as long as needed to provide the service, resolve disputes, maintain required business records, and meet legal obligations. We use reasonable safeguards to protect information, but no online service can guarantee absolute security. If you believe your account or information has been misused, contact us promptly.',
    },
    {
        title: 'Your choices and requests',
        body: 'You can update your profile and saved addresses in the account section. You may contact us to request access to, correction of, or deletion of personal information, or to withdraw consent where processing relies on consent. We may need to retain certain records where the law requires it or where they are needed to resolve a dispute.',
    },
    {
        title: 'Product and health information',
        body: 'Information you send us about your health or product preferences is used only to respond to your request. Please do not include sensitive health details unless they are necessary. Product descriptions are general information and are not a diagnosis or a substitute for advice from a qualified healthcare professional.',
    },
];

export default function PrivacyPolicy() {
    return <PolicyPage title="Privacy Policy" summary="This policy explains what information this store may collect, how we use it, and the choices available to you." sections={sections} closing="This policy should be reviewed and updated when the store’s services, providers, or data practices change." />;
}
