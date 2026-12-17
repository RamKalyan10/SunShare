package com.sunshare.security;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.FirebaseToken;
import org.springframework.stereotype.Component;

/**
 * Abstraction for verifying Firebase ID tokens so production uses {@link FirebaseAuth}
 * and integration tests can stub token verification without live Firebase calls.
 */
public interface FirebaseTokenVerifier {

    VerifiedToken verify(String idToken) throws FirebaseAuthException;

    record VerifiedToken(String uid, String email) {
    }

    @Component
    class DefaultFirebaseTokenVerifier implements FirebaseTokenVerifier {
        @Override
        public VerifiedToken verify(String idToken) throws FirebaseAuthException {
            FirebaseToken decoded = FirebaseAuth.getInstance().verifyIdToken(idToken);
            return new VerifiedToken(decoded.getUid(), decoded.getEmail());
        }
    }
}
