package resource_tests;

import edu.oswego.csc480.entities.User;
import edu.oswego.csc480.repositories.UserRepository;
import edu.oswego.csc480.rest.gift_service.UserResource;
import jakarta.ws.rs.core.Response;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import java.lang.reflect.Field;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

public class UserResourceTest {

    private UserRepository userRepository;
    private UserResource resource;

    @BeforeEach
    public void setUp() throws Exception {
        userRepository = mock(UserRepository.class);
        resource = new UserResource();

        Field userRepoField = UserResource.class.getDeclaredField("userRepository");
        userRepoField.setAccessible(true);
        userRepoField.set(resource, userRepository);

    }

    //No endpoint lists every account: GET /user was removed because any signed-in user could call it
    @Test
    public void noEndpointListsAllUsers() {
        for (java.lang.reflect.Method method : UserResource.class.getDeclaredMethods()) {
            if (method.isAnnotationPresent(jakarta.ws.rs.GET.class)) {
                assertNotNull(method.getAnnotation(jakarta.ws.rs.Path.class), method.getName() + " answers GET /user");
            }
        }
    }

    //GET single user tests
    //GET single user, 200 success
    @Test
    public void getUser_200() {
        User user = new User();
        when(userRepository.findById(1)).thenReturn(Optional.of(user));
        Response response = resource.getUser(1);
        assertEquals(200, response.getStatus());
        assertEquals(user, response.getEntity());
        verify(userRepository).findById(1);
    }

    //GET single user, 404, selected user entity does not exist
    @Test
    public void getUser_404() {
        when(userRepository.findById(1)).thenReturn(Optional.empty());
        Response response = resource.getUser(1);
        assertEquals(404, response.getStatus());
        verify(userRepository).findById(1);
    }

    //CREATE user tests
    //CREATE new user, 201 success
//    @Test
//    public void createUser_201() {
//        User user = new User();
//        when(userRepository.save(user)).thenReturn(user);
//        Response response = resource.createUser(user);
//        assertEquals(201, response.getStatus());
//        assertEquals(user, response.getEntity());
//        verify(userRepository).save(user);
//    }
//
//    //CREATE new user, 400, user entity does not exist (no attributes passed)
//    @Test
//    public void createUser_400() {
//        Response response = resource.createUser(null);
//        assertEquals(400, response.getStatus());
//        verify(userRepository, never()).save(any(User.class));
//    }

    //UPDATE user tests
    //UPDATE existing user, 200 success
    @Test
    public void updateUser_200() {
        User existingUser = new User();
        User updatedUser = new User();
        when(userRepository.findById(1)).thenReturn(Optional.of(existingUser));
        when(userRepository.save(any(User.class))).thenReturn(updatedUser);
        Response response = resource.updateUser(1, updatedUser);
        assertEquals(200, response.getStatus());
        assertEquals(updatedUser, response.getEntity());
        verify(userRepository).findById(1);
        verify(userRepository).save(any(User.class));
    }

    //UPDATE existing user, 404, existing user does not exist
    @Test
    public void updateUser_404() {
        User updatedUser = new User();
        when(userRepository.findById(1)).thenReturn(Optional.empty());
        Response response = resource.updateUser(1, updatedUser);
        assertEquals(404, response.getStatus());
        verify(userRepository).findById(1);
        verify(userRepository, never()).save(any(User.class));
    }

    //UPDATE keeps the password hash and the user's lists, and changes only the fields sent
    @Test
    public void updateUser_keepsPasswordAndLists() {
        User existing = new User();
        existing.setFirstName("Ada");
        existing.setEmail("ada@example.com");
        existing.setPasswordHash("stored-hash");
        existing.setPeople(new java.util.ArrayList<>(List.of(new edu.oswego.csc480.entities.Person())));
        existing.setWishlist(new java.util.ArrayList<>(List.of(new edu.oswego.csc480.entities.UserWishedItem())));
        existing.setAttributes(new java.util.ArrayList<>(List.of(new edu.oswego.csc480.entities.UserAttribute())));

        User change = new User();
        change.setFirstName("Augusta");

        when(userRepository.findById(1)).thenReturn(Optional.of(existing));
        when(userRepository.save(any(User.class))).thenAnswer(call -> call.getArgument(0));

        User saved = (User) resource.updateUser(1, change).getEntity();

        assertSame(existing, saved);
        assertEquals("Augusta", saved.getFirstName());
        assertEquals("ada@example.com", saved.getEmail());
        assertEquals("stored-hash", saved.getPasswordHash());
        assertEquals(1, saved.getPeople().size());
        assertEquals(1, saved.getWishlist().size());
        assertEquals(1, saved.getAttributes().size());
    }

    //DELETE user tests
    //DELETE existing user, 204 success
    @Test
    public void deleteUser_204() {
        User user = new User();
        when(userRepository.findById(1)).thenReturn(Optional.of(user));
        Response response = resource.deleteUser(1);
        assertEquals(204, response.getStatus());
        verify(userRepository).findById(1);
        verify(userRepository).deleteById(1);
    }

    //DELETE existing user, 404, selected user does not exist
    @Test
    public void deleteUser_404() {
        when(userRepository.findById(1)).thenReturn(Optional.empty());
        Response response = resource.deleteUser(1);
        assertEquals(404, response.getStatus());
        verify(userRepository).findById(1);
        verify(userRepository, never()).deleteById(any());
    }
}
