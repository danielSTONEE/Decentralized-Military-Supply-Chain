 
;; Supply Token Contract
;; Clarity version: latest (Stacks 2.1+)
;; This contract implements a fungible token (SIP-010 compliant) for representing military supply units.
;; It includes minting, burning, transferring, allowances, admin controls, pausing, and multiple minters.
;; Tokens can be minted by authorized minters, transferred, and burned upon delivery.

;; Error codes
(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INSUFFICIENT-BALANCE u101)
(define-constant ERR-INVALID-SPENDER u102)
(define-constant ERR-MAX-SUPPLY-REACHED u103)
(define-constant ERR-PAUSED u104)
(define-constant ERR-ZERO-ADDRESS u105)
(define-constant ERR-INSUFFICIENT-ALLOWANCE u106)
(define-constant ERR-INVALID-AMOUNT u107)
(define-constant ERR-NOT-MINTER u108)

;; Token metadata (SIP-010)
(define-fungible-token supply-token u1000000000000) ;; Max supply: 1 trillion units

(define-constant TOKEN-NAME "Military Supply Token")
(define-constant TOKEN-SYMBOL "MST")
(define-constant TOKEN-DECIMALS u0) ;; Whole units for supplies

;; Contract state
(define-data-var contract-admin principal tx-sender)
(define-data-var paused bool false)

;; Minters map for multiple authorized minters
(define-map minters principal bool)

;; Allowances map (owner -> (spender -> amount))
(define-map allowances { owner: principal, spender: principal } uint)

;; Private helper: check if caller is admin
(define-private (is-admin)
  (is-eq tx-sender (var-get contract-admin))
)

;; Private helper: check if address is zero (burn address or invalid)
(define-private (is-zero-address (addr principal))
  (is-eq addr 'SP000000000000000000002Q6VF78)
)

;; Private helper: ensure contract is not paused
(define-private (ensure-not-paused)
  (asserts! (not (var-get paused)) (err ERR-PAUSED))
)

;; Private helper: check if caller is minter or admin
(define-private (is-minter)
  (or (is-admin) (default-to false (map-get? minters tx-sender)))
)

;; SIP-010: Get token name
(define-read-only (get-name)
  (ok TOKEN-NAME)
)

;; SIP-010: Get token symbol
(define-read-only (get-symbol)
  (ok TOKEN-SYMBOL)
)

;; SIP-010: Get token decimals
(define-read-only (get-decimals)
  (ok TOKEN-DECIMALS)
)

;; SIP-010: Get balance of an account
(define-read-only (get-balance (account principal))
  (ok (ft-get-balance supply-token account))
)

;; SIP-010: Get total supply
(define-read-only (get-total-supply)
  (ok (ft-get-supply supply-token))
)

;; SIP-010: Transfer tokens
(define-public (transfer (amount uint) (sender principal) (recipient principal) (memo (optional (buff 34))))
  (begin
    (asserts! (is-eq tx-sender sender) (err ERR-NOT-AUTHORIZED))
    (ensure-not-paused)
    (asserts! (not (is-zero-address recipient)) (err ERR-ZERO-ADDRESS))
    (asserts! (> amount u0) (err ERR-INVALID-AMOUNT))
    (try! (ft-transfer? supply-token amount sender recipient))
    (match memo some-memo (print some-memo) true)
    (print { event: "transfer", from: sender, to: recipient, amount: amount })
    (ok true)
  )
)

;; Extension: Transfer from (using allowance)
(define-public (transfer-from (amount uint) (owner principal) (recipient principal))
  (let ((allowance (default-to u0 (map-get? allowances { owner: owner, spender: tx-sender }))))
    (ensure-not-paused)
    (asserts! (not (is-zero-address recipient)) (err ERR-ZERO-ADDRESS))
    (asserts! (> amount u0) (err ERR-INVALID-AMOUNT))
    (asserts! (>= allowance amount) (err ERR-INSUFFICIENT-ALLOWANCE))
    (asserts! (>= (ft-get-balance supply-token owner) amount) (err ERR-INSUFFICIENT-BALANCE))
    (map-set allowances { owner: owner, spender: tx-sender } (- allowance amount))
    (try! (as-contract (ft-transfer? supply-token amount owner recipient)))
    (print { event: "transfer-from", from: owner, to: recipient, amount: amount, spender: tx-sender })
    (ok true)
  )
)

;; Approve spender to transfer tokens
(define-public (approve (spender principal) (amount uint))
  (begin
    (ensure-not-paused)
    (asserts! (not (is-zero-address spender)) (err ERR-ZERO-ADDRESS))
    (asserts! (> amount u0) (err ERR-INVALID-AMOUNT))
    (map-set allowances { owner: tx-sender, spender: spender } amount)
    (print { event: "approve", owner: tx-sender, spender: spender, amount: amount })
    (ok true)
  )
)

;; Increase allowance
(define-public (increase-allowance (spender principal) (added-amount uint))
  (begin
    (ensure-not-paused)
    (asserts! (not (is-zero-address spender)) (err ERR-ZERO-ADDRESS))
    (asserts! (> added-amount u0) (err ERR-INVALID-AMOUNT))
    (let ((current-allowance (default-to u0 (map-get? allowances { owner: tx-sender, spender: spender }))))
      (map-set allowances { owner: tx-sender, spender: spender } (+ current-allowance added-amount))
      (print { event: "increase-allowance", owner: tx-sender, spender: spender, added: added-amount, total: (+ current-allowance added-amount) })
      (ok true)
    )
  )
)

;; Decrease allowance
(define-public (decrease-allowance (spender principal) (subtracted-amount uint))
  (begin
    (ensure-not-paused)
    (asserts! (not (is-zero-address spender)) (err ERR-ZERO-ADDRESS))
    (asserts! (> subtracted-amount u0) (err ERR-INVALID-AMOUNT))
    (let ((current-allowance (default-to u0 (map-get? allowances { owner: tx-sender, spender: spender }))))
      (asserts! (>= current-allowance subtracted-amount) (err ERR-INSUFFICIENT-ALLOWANCE))
      (map-set allowances { owner: tx-sender, spender: spender } (- current-allowance subtracted-amount))
      (print { event: "decrease-allowance", owner: tx-sender, spender: spender, subtracted: subtracted-amount, total: (- current-allowance subtracted-amount) })
      (ok true)
    )
  )
)

;; Get allowance
(define-read-only (get-allowance (owner principal) (spender principal))
  (ok (default-to u0 (map-get? allowances { owner: owner, spender: spender })))
)

;; Admin: Transfer admin role
(define-public (transfer-admin (new-admin principal))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (asserts! (not (is-zero-address new-admin)) (err ERR-ZERO-ADDRESS))
    (var-set contract-admin new-admin)
    (print { event: "transfer-admin", new-admin: new-admin })
    (ok true)
  )
)

;; Admin: Pause/unpause
(define-public (set-paused (pause bool))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (var-set paused pause)
    (print { event: "set-paused", paused: pause })
    (ok pause)
  )
)

;; Admin: Add minter
(define-public (add-minter (new-minter principal))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (asserts! (not (is-zero-address new-minter)) (err ERR-ZERO-ADDRESS))
    (map-set minters new-minter true)
    (print { event: "add-minter", minter: new-minter })
    (ok true)
  )
)

;; Admin: Remove minter
(define-public (remove-minter (minter principal))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (map-delete minters minter)
    (print { event: "remove-minter", minter: minter })
    (ok true)
  )
)

;; Check if address is minter
(define-read-only (is-minter-address (addr principal))
  (ok (default-to false (map-get? minters addr)))
)

;; Mint tokens (by minter)
(define-public (mint (recipient principal) (amount uint))
  (begin
    (asserts! (is-minter) (err ERR-NOT-MINTER))
    (ensure-not-paused)
    (asserts! (not (is-zero-address recipient)) (err ERR-ZERO-ADDRESS))
    (asserts! (> amount u0) (err ERR-INVALID-AMOUNT))
    (try! (ft-mint? supply-token amount recipient))
    (print { event: "mint", recipient: recipient, amount: amount })
    (ok true)
  )
)

;; Burn tokens (by owner, upon delivery)
(define-public (burn (amount uint))
  (begin
    (ensure-not-paused)
    (asserts! (> amount u0) (err ERR-INVALID-AMOUNT))
    (try! (ft-burn? supply-token amount tx-sender))
    (print { event: "burn", owner: tx-sender, amount: amount })
    (ok true)
  )
)

;; Get admin
(define-read-only (get-admin)
  (ok (var-get contract-admin))
)

;; Check paused
(define-read-only (is-paused)
  (ok (var-get paused))
)

;; Initialization: Set initial minter (admin)
(map-set minters (var-get contract-admin) true)