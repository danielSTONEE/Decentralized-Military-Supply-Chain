import { describe, it, expect, beforeEach } from "vitest";

type Result<T = boolean> = { value: T } | { error: number };

interface MockContract {
	admin: string;
	paused: boolean;
	totalSupply: bigint;
	balances: Map<string, bigint>;
	minters: Map<string, boolean>;
	allowances: Map<string, bigint>; // Key as `${owner}:${spender}`
	MAX_SUPPLY: bigint;

	isAdmin(caller: string): boolean;
	isMinter(caller: string): boolean;
	setPaused(caller: string, pause: boolean): Result<boolean>;
	addMinter(caller: string, newMinter: string): Result;
	removeMinter(caller: string, minter: string): Result;
	mint(caller: string, recipient: string, amount: bigint): Result;
	burn(caller: string, amount: bigint): Result;
	transfer(
		caller: string,
		sender: string,
		recipient: string,
		amount: bigint
	): Result;
	approve(caller: string, spender: string, amount: bigint): Result;
	increaseAllowance(caller: string, spender: string, added: bigint): Result;
	decreaseAllowance(
		caller: string,
		spender: string,
		subtracted: bigint
	): Result;
	transferFrom(
		caller: string,
		owner: string,
		recipient: string,
		amount: bigint
	): Result;
	getBalance(account: string): bigint;
	getTotalSupply(): bigint;
	getAllowance(owner: string, spender: string): bigint;
}

const mockContract: MockContract = {
	admin: "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM",
	paused: false,
	totalSupply: 0n,
	balances: new Map(),
	minters: new Map(),
	allowances: new Map(),
	MAX_SUPPLY: 1000000000000n,

	isAdmin(caller: string) {
		return caller === this.admin;
	},

	isMinter(caller: string) {
		return this.isAdmin(caller) || (this.minters.get(caller) ?? false);
	},

	setPaused(caller: string, pause: boolean): Result<boolean> {
		if (!this.isAdmin(caller)) return { error: 100 };
		this.paused = pause;
		return { value: pause };
	},

	addMinter(caller: string, newMinter: string): Result {
		if (!this.isAdmin(caller)) return { error: 100 };
		this.minters.set(newMinter, true);
		return { value: true };
	},

	removeMinter(caller: string, minter: string): Result {
		if (!this.isAdmin(caller)) return { error: 100 };
		this.minters.delete(minter);
		return { value: true };
	},

	mint(caller: string, recipient: string, amount: bigint): Result {
		if (!this.isMinter(caller)) return { error: 108 };
		if (this.paused) return { error: 104 };
		if (this.totalSupply + amount > this.MAX_SUPPLY) return { error: 103 };
		const bal = this.balances.get(recipient) ?? 0n;
		this.balances.set(recipient, bal + amount);
		this.totalSupply += amount;
		return { value: true };
	},

	burn(caller: string, amount: bigint): Result {
		if (this.paused) return { error: 104 };
		const bal = this.balances.get(caller) ?? 0n;
		if (bal < amount) return { error: 101 };
		this.balances.set(caller, bal - amount);
		this.totalSupply -= amount;
		return { value: true };
	},

	transfer(
		caller: string,
		sender: string,
		recipient: string,
		amount: bigint
	): Result {
		if (caller !== sender) return { error: 100 };
		if (this.paused) return { error: 104 };
		const bal = this.balances.get(sender) ?? 0n;
		if (bal < amount) return { error: 101 };
		this.balances.set(sender, bal - amount);
		const recBal = this.balances.get(recipient) ?? 0n;
		this.balances.set(recipient, recBal + amount);
		return { value: true };
	},

	approve(caller: string, spender: string, amount: bigint): Result {
		if (this.paused) return { error: 104 };
		const key = `${caller}:${spender}`;
		this.allowances.set(key, amount);
		return { value: true };
	},

	increaseAllowance(caller: string, spender: string, added: bigint): Result {
		if (this.paused) return { error: 104 };
		const key = `${caller}:${spender}`;
		const current = this.allowances.get(key) ?? 0n;
		this.allowances.set(key, current + added);
		return { value: true };
	},

	decreaseAllowance(
		caller: string,
		spender: string,
		subtracted: bigint
	): Result {
		if (this.paused) return { error: 104 };
		const key = `${caller}:${spender}`;
		const current = this.allowances.get(key) ?? 0n;
		if (current < subtracted) return { error: 106 };
		this.allowances.set(key, current - subtracted);
		return { value: true };
	},

	transferFrom(
		caller: string,
		owner: string,
		recipient: string,
		amount: bigint
	): Result {
		if (this.paused) return { error: 104 };
		const key = `${owner}:${caller}`;
		const allowance = this.allowances.get(key) ?? 0n;
		if (allowance < amount) return { error: 106 };
		const ownerBal = this.balances.get(owner) ?? 0n;
		if (ownerBal < amount) return { error: 101 };
		this.allowances.set(key, allowance - amount);
		this.balances.set(owner, ownerBal - amount);
		const recBal = this.balances.get(recipient) ?? 0n;
		this.balances.set(recipient, recBal + amount);
		return { value: true };
	},

	getBalance(account: string): bigint {
		return this.balances.get(account) ?? 0n;
	},

	getTotalSupply(): bigint {
		return this.totalSupply;
	},

	getAllowance(owner: string, spender: string): bigint {
		const key = `${owner}:${spender}`;
		return this.allowances.get(key) ?? 0n;
	},
};

describe("Supply Token Contract", () => {
	beforeEach(() => {
		mockContract.admin = "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM";
		mockContract.paused = false;
		mockContract.totalSupply = 0n;
		mockContract.balances.clear();
		mockContract.minters.clear();
		mockContract.allowances.clear();
		mockContract.minters.set(mockContract.admin, true); // Initial minter
	});

	it("should allow admin to add minter", () => {
		const result = mockContract.addMinter(
			mockContract.admin,
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF"
		);
		expect(result).toEqual({ value: true });
		expect(
			mockContract.minters.get("ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF")
		).toBe(true);
	});

	it("should prevent non-admin from adding minter", () => {
		const result = mockContract.addMinter(
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP"
		);
		expect(result).toEqual({ error: 100 });
	});

	it("should allow minter to mint tokens", () => {
		const result = mockContract.mint(
			mockContract.admin,
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			1000n
		);
		expect(result).toEqual({ value: true });
		expect(
			mockContract.getBalance("ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF")
		).toBe(1000n);
		expect(mockContract.getTotalSupply()).toBe(1000n);
	});

	it("should prevent minting over max supply", () => {
		const result = mockContract.mint(
			mockContract.admin,
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			1000000000001n
		);
		expect(result).toEqual({ error: 103 });
	});

	it("should prevent non-minter from minting", () => {
		const result = mockContract.mint(
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP",
			100n
		);
		expect(result).toEqual({ error: 108 });
	});

	it("should allow owner to burn tokens", () => {
		mockContract.mint(
			mockContract.admin,
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			500n
		);
		const result = mockContract.burn(
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			200n
		);
		expect(result).toEqual({ value: true });
		expect(
			mockContract.getBalance("ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF")
		).toBe(300n);
		expect(mockContract.getTotalSupply()).toBe(300n);
	});

	it("should prevent burning more than balance", () => {
		mockContract.mint(
			mockContract.admin,
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			100n
		);
		const result = mockContract.burn(
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			200n
		);
		expect(result).toEqual({ error: 101 });
	});

	it("should allow transfer by owner", () => {
		mockContract.mint(
			mockContract.admin,
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			500n
		);
		const result = mockContract.transfer(
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP",
			200n
		);
		expect(result).toEqual({ value: true });
		expect(
			mockContract.getBalance("ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF")
		).toBe(300n);
		expect(
			mockContract.getBalance("ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP")
		).toBe(200n);
	});

	it("should prevent transfer by non-owner", () => {
		mockContract.mint(
			mockContract.admin,
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			500n
		);
		const result = mockContract.transfer(
			"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP",
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP",
			200n
		);
		expect(result).toEqual({ error: 100 });
	});

	it("should allow approve and transfer-from", () => {
		mockContract.mint(
			mockContract.admin,
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			500n
		);
		const approveResult = mockContract.approve(
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP",
			300n
		);
		expect(approveResult).toEqual({ value: true });
		expect(
			mockContract.getAllowance(
				"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
				"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP"
			)
		).toBe(300n);
		const transferFromResult = mockContract.transferFrom(
			"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP",
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			"ST4J484375NBJ44EZMV9HRBP4FZT6XJR8BG9B5DQ",
			200n
		);
		expect(transferFromResult).toEqual({ value: true });
		expect(
			mockContract.getBalance("ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF")
		).toBe(300n);
		expect(
			mockContract.getBalance("ST4J484375NBJ44EZMV9HRBP4FZT6XJR8BG9B5DQ")
		).toBe(200n);
		expect(
			mockContract.getAllowance(
				"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
				"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP"
			)
		).toBe(100n);
	});

	it("should prevent transfer-from without allowance", () => {
		mockContract.mint(
			mockContract.admin,
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			500n
		);
		const result = mockContract.transferFrom(
			"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP",
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			"ST4J484375NBJ44EZMV9HRBP4FZT6XJR8BG9B5DQ",
			200n
		);
		expect(result).toEqual({ error: 106 });
	});

	it("should allow increase and decrease allowance", () => {
		mockContract.mint(
			mockContract.admin,
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			500n
		);
		mockContract.approve(
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP",
			100n
		);
		const increaseResult = mockContract.increaseAllowance(
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP",
			200n
		);
		expect(increaseResult).toEqual({ value: true });
		expect(
			mockContract.getAllowance(
				"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
				"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP"
			)
		).toBe(300n);
		const decreaseResult = mockContract.decreaseAllowance(
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP",
			50n
		);
		expect(decreaseResult).toEqual({ value: true });
		expect(
			mockContract.getAllowance(
				"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
				"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP"
			)
		).toBe(250n);
	});

	it("should prevent decrease allowance below zero", () => {
		mockContract.approve(
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP",
			100n
		);
		const result = mockContract.decreaseAllowance(
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP",
			200n
		);
		expect(result).toEqual({ error: 106 });
	});

	it("should not allow operations when paused", () => {
		mockContract.setPaused(mockContract.admin, true);
		const mintResult = mockContract.mint(
			mockContract.admin,
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			100n
		);
		expect(mintResult).toEqual({ error: 104 });
		const transferResult = mockContract.transfer(
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP",
			50n
		);
		expect(transferResult).toEqual({ error: 104 });
		const burnResult = mockContract.burn(
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			50n
		);
		expect(burnResult).toEqual({ error: 104 });
		const approveResult = mockContract.approve(
			"ST2CY5V39NHDP5P0TP4KSN6GWGBSK4TP6RFHPR0MF",
			"ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N3D2TVP",
			100n
		);
		expect(approveResult).toEqual({ error: 104 });
	});
});
