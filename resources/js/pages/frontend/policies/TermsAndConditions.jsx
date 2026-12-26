import PolicyPage from '@/components/common/PolicyPage';

const sections = [
    {
        title: 'Using this store',
        body: 'These terms apply when you browse or use this online store. By placing an order, you confirm that the information you provide is accurate and that you are legally able to make the purchase. If you create an account, keep your sign-in details private and tell us promptly if you suspect unauthorised access.',
    },
    {
        title: 'Product information and Ayurvedic wellness',
        body: 'We work to keep product descriptions, ingredient lists, directions, quantities, prices, and images accurate. Natural ingredients and screens can cause minor differences in colour, texture, or appearance. The product label and instructions supplied with the item should be read before use. Content on this website is for general information and is not medical advice; products are not a substitute for diagnosis or treatment by a qualified professional. If you are pregnant, nursing, taking medication, have a health condition, or have a known allergy, consult a qualified healthcare professional before using a product. Stop use if irritation or an unexpected reaction occurs.',
    },
    {
        title: 'Prices, availability, and order acceptance',
        body: 'Prices and stock can change. The price, shipping charge, taxes where applicable, and total payable will be shown before you confirm an order. Submitting an order is an offer to buy; an order is accepted when we send an order confirmation. If an item is unavailable or a clear listing or pricing error prevents us from fulfilling the order, we will contact you and refund any amount collected for the affected item.',
    },
    {
        title: 'Payments and delivery',
        body: 'Use the payment methods displayed at checkout and provide accurate delivery details. We may use payment and delivery service providers to complete your order. Delivery estimates, shipping fees, cancellation requests, and return or refund steps are described in our Shipping, Returns & Refunds Policy.',
    },
    {
        title: 'Accounts, reviews, and acceptable use',
        body: 'Do not use another person’s account without permission, submit false information, interfere with the store, or misuse its content. Reviews and messages should be honest and lawful. We may restrict access or cancel an order where necessary to address fraud, security risks, or unlawful use, while respecting applicable consumer rights.',
    },
    {
        title: 'Intellectual property',
        body: 'Store text, photographs, logos, designs, and other materials belong to the store or their respective rights holders. You may use them to browse and shop. Reproducing or using them commercially requires the rights holder’s permission.',
    },
    {
        title: 'Changes and applicable law',
        body: 'We may update these terms as the store or applicable requirements change. Updated terms apply from the date shown on this page and do not remove rights already provided by law. Indian law applies, and disputes may be taken to a court with competent jurisdiction. Nothing in these terms excludes a consumer right that cannot lawfully be excluded.',
    },
];

export default function TermsAndConditions() {
    return <PolicyPage title="Terms & Conditions" summary="Please read these terms before using the store or placing an order." sections={sections} closing="Please also read our Privacy Policy and Shipping, Returns & Refunds Policy." />;
}
