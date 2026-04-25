import User from "../models/User.js";

const DELIVERY_APPROVAL_STATUSES = new Set(["pending", "approved", "rejected"]);

const sanitizeDeliveryPartner = (partner) => ({
  _id: partner._id,
  name: partner.name,
  email: partner.email,
  phoneNumber: partner.phoneNumber || "",
  role: partner.role,
  createdAt: partner.createdAt,
  updatedAt: partner.updatedAt,
  deliveryProfile: {
    approvalStatus: partner.deliveryProfile?.approvalStatus || "pending",
    addressLine: partner.deliveryProfile?.addressLine || "",
    city: partner.deliveryProfile?.city || "",
    postalCode: partner.deliveryProfile?.postalCode || "",
    vehicleNumber: partner.deliveryProfile?.vehicleNumber || "",
    reviewedAt: partner.deliveryProfile?.reviewedAt || null,
  },
});

const getDeliveryPartners = async (_req, res) => {
  const partners = await User.find({ role: "delivery_partner" }).select("-password").sort({ createdAt: -1 });
  return res.status(200).json(partners.map(sanitizeDeliveryPartner));
};

const updateDeliveryPartnerApproval = async (req, res) => {
  const nextStatus = String(req.body?.approvalStatus || "").trim().toLowerCase();

  if (!DELIVERY_APPROVAL_STATUSES.has(nextStatus)) {
    return res.status(400).json({ message: "Invalid approval status" });
  }

  const partner = await User.findById(req.params.id);

  if (!partner || partner.role !== "delivery_partner") {
    return res.status(404).json({ message: "Delivery partner not found" });
  }

  partner.deliveryProfile = {
    approvalStatus: nextStatus,
    addressLine: partner.deliveryProfile?.addressLine || "",
    city: partner.deliveryProfile?.city || "",
    postalCode: partner.deliveryProfile?.postalCode || "",
    vehicleNumber: partner.deliveryProfile?.vehicleNumber || "",
    reviewedAt: nextStatus === "pending" ? null : new Date(),
  };

  await partner.save();

  return res.status(200).json(sanitizeDeliveryPartner(partner));
};

export { getDeliveryPartners, updateDeliveryPartnerApproval };
