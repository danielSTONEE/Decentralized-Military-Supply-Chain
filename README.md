# Decentralized Military Supply Chain

A blockchain-powered platform to streamline military supply chain logistics, ensuring transparency, traceability, and security for critical supplies like equipment, medical supplies, and rations.

---

## Overview

The Decentralized Military Supply Chain platform leverages blockchain technology to address real-world challenges in military logistics, such as fraud, delays, and lack of transparency. It consists of five core smart contracts built with Clarity to manage the supply chain process securely and efficiently:

1. **Supply Token Contract** – Issues tokens representing supply units for tracking and verification.
2. **Shipment Tracking Contract** – Records and tracks the movement of supplies across the supply chain.
3. **Authenticity Verification Contract** – Ensures supplies are genuine and untampered using cryptographic proofs.
4. **Inventory Management Contract** – Manages stock levels and automates reordering processes.
5. **Access Control Contract** – Enforces role-based access for military personnel and suppliers.

---

## Features

- **Tokenized supply units** for secure tracking of goods  
- **Real-time shipment tracking** with immutable records  
- **Authenticity verification** to prevent counterfeit supplies  
- **Automated inventory management** to avoid shortages  
- **Role-based access control** for secure operations  
- **Transparent audit trails** for all supply chain activities  
- **Decentralized data storage** to ensure resilience  

---

## Smart Contracts

### Supply Token Contract
- Mints tokens representing supply units (e.g., medical kits, rations)
- Tracks ownership and transfer of supply tokens
- Burns tokens upon delivery confirmation

### Shipment Tracking Contract
- Logs shipment details (origin, destination, status)
- Updates shipment status at each checkpoint
- Provides immutable audit trail for tracking

### Authenticity Verification Contract
- Verifies supply authenticity using cryptographic hashes
- Integrates with off-chain data (e.g., manufacturer certifications)
- Flags tampered or counterfeit supplies

### Inventory Management Contract
- Monitors stock levels at military bases and warehouses
- Triggers automated reordering when thresholds are met
- Records inventory updates on-chain

### Access Control Contract
- Manages permissions for suppliers, logistics personnel, and military officers
- Enforces role-based access to contract functions
- Logs all access attempts for auditing

---

## Installation

1. Install [Clarinet CLI](https://docs.hiro.so/clarinet/getting-started)
2. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/military-supply-chain.git
   ```
3. Run tests:
    ```bash
    npm test
    ```
4. Deploy contracts:
    ```bash
    clarinet deploy
    ```

## Usage

Each smart contract is designed to operate independently while integrating with others to form a cohesive supply chain ecosystem. Refer to individual contract documentation for detailed function calls, parameters, and usage examples.

## License

MIT License
