class AddressResponseDTO {
  constructor(address, message = 'Address operation successful') {
    this.success = true;
    this.message = message;
    this.address = {
      id: address._id,
      firstName: address.firstName,
      lastName: address.lastName,
      phone: address.phone,
      address: address.address,
      governorate: address.governorate,
      city: address.city,
      postalCode: address.postalCode,
      label: address.label,
      isDefault: address.isDefault,
      createdAt: address.createdAt
    };
  }
}

module.exports = AddressResponseDTO;
