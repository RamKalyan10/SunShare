package com.sunshare.security;

import com.sunshare.models.User;
import com.sunshare.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Loads {@link UserPrincipal} records for Spring Security authentication and JWT validation.
 * Supports community-scoped member login ({@code communityId + username}) as well as global admin login.
 */
@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        List<User> matches = userRepository.findByUsernameIgnoreCase(username);
        if (matches.isEmpty()) {
            throw new UsernameNotFoundException("User not found: " + username);
        }
        return new UserPrincipal(matches.get(0));
    }

    @Transactional(readOnly = true)
    public UserPrincipal loadUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with id: " + id));
        return new UserPrincipal(user);
    }

    @Transactional(readOnly = true)
    public UserPrincipal loadUserForLogin(Long communityId, String username) {
        User user;
        if (communityId != null) {
            user = userRepository.findByCommunityIdAndUsernameIgnoreCase(communityId, username)
                    .orElseThrow(() -> new UsernameNotFoundException("Invalid community or username"));
        } else {
            user = userRepository.findByCommunityIsNullAndUsernameIgnoreCase(username)
                    .orElseGet(() -> {
                        List<User> matches = userRepository.findByUsernameIgnoreCase(username);
                        if (matches.size() == 1) {
                            return matches.get(0);
                        }
                        throw new UsernameNotFoundException("User not found or community selection required");
                    });
        }
        return new UserPrincipal(user);
    }
}
