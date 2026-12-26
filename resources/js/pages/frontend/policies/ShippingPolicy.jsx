import PolicyPage from '@/components/common/PolicyPage';

const sections = [
    {
        title: 'Where we deliver',
        body: 'We currently offer standard delivery within India to serviceable pin codes. Delivery availability is confirmed using the address entered at checkout. If a location cannot be served, we will let you know before accepting the order.',
    },
    {
        title: 'Order processing and delivery estimates',
        body: 'After an order is accepted and payment is confirmed where required, we aim to pack and dispatch it within 1–2 business days. Standard delivery usually takes a further 3–6 business days after dispatch. These are estimates, not guaranteed delivery dates. Remote locations, carrier capacity, weather, holidays, or other events outside our reasonable control can add time.',
    },
    {
        title: 'Shipping charges',
        body: 'The current store offer is free standard shipping on orders of ₹499 or more and a ₹49 standard shipping fee on orders below ₹499. The applicable shipping charge and any other compulsory charges will be shown before you place the order. The checkout total is the amount to review before confirming.',
    },
    {
        title: 'Address and delivery updates',
        body: 'Please check that your recipient name, phone number, pin code, and complete address are correct before confirming. Contact customer care as soon as possible if you need to correct an address; changes may not be possible after dispatch. If tracking is available for your shipment, we will share the tracking details using the contact information on the order.',
    },
    {
        title: 'Failed or delayed delivery',
        body: 'The carrier may contact you to arrange delivery. If delivery cannot be completed because the address is incomplete or nobody is available, the parcel may be returned to us. Contact us to discuss re-delivery or the applicable refund. We will notify you if we learn of a material delay and explain the available options.',
    },
    {
        title: 'Damaged, leaking, or incorrect items',
        body: 'Please contact us within 48 hours after delivery if an item is damaged, leaking, missing, or different from what you ordered. Share the order number and clear photos of the item and packaging so we can review the issue. We will arrange an appropriate replacement or refund for verified issues, subject to applicable consumer rights.',
    },
    {
        title: 'Cancellation, returns, and refunds',
        body: 'Contact customer care promptly to request cancellation; cancellation may not be possible after dispatch. For hygiene and product-safety reasons, we generally cannot accept a change-of-mind return of opened personal-care or consumable products. This does not limit your rights if an item is defective, damaged, incorrect, spurious, or materially different from its description. Approved refunds are sent to the original payment method where possible, within the period required by applicable rules.',
    },
];

export default function ShippingPolicy() {
    return <PolicyPage title="Shipping, Returns & Refunds" summary="How we pack, dispatch, deliver, and help when an order arrives with a problem." sections={sections} closing="Delivery estimates and shipping charges are confirmed on the product and checkout pages before an order is placed." />;
}
