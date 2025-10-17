## How WebAuthn Works?

**1. Registration:** When a user registers with a website, a unique public-private key pair is generated.

**2. Key Storage:** The private key remains securely on the user's device (like a phone or security key) and is never shared. The corresponding public key is stored by the 
website. 

**3. Authentication:** To log in, the website sends a challenge to the browser, which prompts the user's device (the authenticator) to sign the challenge using the stored private key. 

**4. Verification:** The signed challenge is sent back to the website, which verifies it with the stored public key to confirm the user's identity without needing a password. 