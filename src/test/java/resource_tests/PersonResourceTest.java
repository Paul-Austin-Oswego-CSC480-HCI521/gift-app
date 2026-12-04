package resource_tests;

import edu.oswego.csc480.entities.Person;
import edu.oswego.csc480.entities.User;
import edu.oswego.csc480.entities.UserAttribute;
import edu.oswego.csc480.repositories.UserRepository;
import edu.oswego.csc480.rest.gift_service.PersonResource;
import jakarta.ws.rs.core.Response;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

public class PersonResourceTest {
    private UserRepository userRepository;
    private PersonResource resource;

    @BeforeEach
    public void setUp() throws Exception {
        userRepository = mock(UserRepository.class);
        resource = new PersonResource();
        java.lang.reflect.Field field = PersonResource.class.getDeclaredField("userRepository");
        field.setAccessible(true);
        field.set(resource, userRepository);
    }

    //GET all people tests
    //GET all people belonging to a user, 200 success
    @Test
    public void getPeople_200() {
        User user = new User();
        Person person1 = new Person();
        person1.setId(1);
        Person person2 = new Person();
        person2.setId(2);
        ArrayList<Person> people = new ArrayList<>();
        people.add(person1);
        people.add(person2);
        user.setPeople(people);
        when(userRepository.findById(1)).thenReturn(Optional.of(user));
        Response response = resource.getPeople(1);
        assertEquals(200, response.getStatus());
        assertEquals(people, response.getEntity());
        verify(userRepository).findById(1);
    }

    //GET all people for a user, 404, user entity does not exist
    @Test
    public void getPeople_404() {
        when(userRepository.findById(1)).thenReturn(Optional.empty());
        Response response = resource.getPeople(1);
        assertEquals(404, response.getStatus());
        verify(userRepository).findById(1);
    }

    //GET single person tests
    //GET single person from a user, 200 success
    @Test
    public void getPerson_200() {
        User user = new User();
        Person person = new Person();
        person.setId(1);
        person.setFirstName("Grace");
        ArrayList<Person> people = new ArrayList<>();
        people.add(person);
        user.setPeople(people);
        when(userRepository.findById(1)).thenReturn(Optional.of(user));
        Response response = resource.getPerson(1, 1);
        assertEquals(200, response.getStatus());
        Map<?, ?> body = (Map<?, ?>) response.getEntity();
        assertEquals(1, body.get("id"));
        assertEquals("Grace", body.get("firstName"));
        assertEquals(Map.of(), body.get("preferences"));
        verify(userRepository).findById(1);
    }

    //GET single person whose email matches an account, 200 with that account's preferences
    @Test
    public void getPerson_200_matchingAccountPreferences() {
        UserAttribute attribute = new UserAttribute();
        attribute.setFavoriteColor("Blue, Green");
        attribute.setShirtSize("M");
        User account = new User();
        account.setAttributes(new ArrayList<>(List.of(attribute)));
        when(userRepository.findByEmail("grace@example.com")).thenReturn(Optional.of(account));

        Map<?, ?> preferences = getPreferencesForPersonWithEmail(" grace@example.com ");

        assertEquals("Blue, Green", preferences.get("favoriteColor"));
        assertEquals("M", preferences.get("shirtSize"));
        verify(userRepository).findByEmail("grace@example.com");
    }

    //GET single person whose email matches no account, 200 with empty preferences
    @Test
    public void getPerson_200_noMatchingAccount() {
        when(userRepository.findByEmail("nobody@example.com")).thenReturn(Optional.empty());

        Map<?, ?> preferences = getPreferencesForPersonWithEmail("nobody@example.com");

        assertEquals(Map.of(), preferences);
        verify(userRepository).findByEmail("nobody@example.com");
    }

    private Map<?, ?> getPreferencesForPersonWithEmail(String email) {
        User user = new User();
        Person person = new Person();
        person.setId(1);
        person.setEmail(email);
        user.setPeople(new ArrayList<>(List.of(person)));
        when(userRepository.findById(1)).thenReturn(Optional.of(user));
        Response response = resource.getPerson(1, 1);
        assertEquals(200, response.getStatus());
        return (Map<?, ?>) ((Map<?, ?>) response.getEntity()).get("preferences");
    }

    //GET single person from a user, 404, user entity does not exist
    @Test
    public void getPerson_404_1() {
        when(userRepository.findById(1)).thenReturn(Optional.empty());
        Response response = resource.getPerson(1, 1);
        assertEquals(404, response.getStatus());
        verify(userRepository).findById(1);
    }

    //GET single person from a user, 404, person entity does not exist
    @Test
    public void getPerson_404_2() {
        User user = new User();
        Person person = new Person();
        person.setId(1);
        ArrayList<Person> people = new ArrayList<>();
        people.add(person);
        user.setPeople(people);
        when(userRepository.findById(1)).thenReturn(Optional.of(user));
        Response response = resource.getPerson(1, 999);
        assertEquals(404, response.getStatus());
        verify(userRepository).findById(1);
    }

    //CREATE person tests
    //CREATE new person, 201 success
    @Test
    public void createPerson_201() {
        User user= new User();
        ArrayList<Person> people = new ArrayList<>();
        user.setPeople(people);
        Person person = named("Grace", "Hopper");
        when(userRepository.findById(1)).thenReturn(Optional.of(user));
        when(userRepository.save(user)).thenReturn(user);
        Response response = resource.createPerson(1, person);
        assertEquals(201, response.getStatus());
        assertEquals(person, response.getEntity());
        assertEquals(user, person.getUser());
        assertTrue(user.getPeople().contains(person));
        verify(userRepository).findById(1);
        verify(userRepository).save(user);
    }

    //CREATE new person, 400, person entity does not exist (no attributes inputted)
    @Test
    public void createPerson_400() {
        Response response = resource.createPerson(1, null);
        assertEquals(400, response.getStatus());
        verify(userRepository, never()).findById(any());
        verify(userRepository, never()).save(any(User.class));
    }

    //CREATE new person, 400, a first or last name is missing or blank
    @Test
    public void createPerson_400_missingName() {
        for (String[] names : new String[][] {{null, "Hopper"}, {" ", "Hopper"}, {"Grace", null}, {"Grace", ""}}) {
            assertEquals(400, resource.createPerson(1, named(names[0], names[1])).getStatus());
        }
        verify(userRepository, never()).save(any(User.class));
    }

    private static Person named(String first, String last) {
        Person person = new Person();
        person.setFirstName(first);
        person.setLastName(last);
        return person;
    }

    //CREATE new person, 404, user entity does not exist
    @Test
    public void createPerson_404() {
        Person person = named("Grace", "Hopper");
        when(userRepository.findById(1)).thenReturn(Optional.empty());
        Response response = resource.createPerson(1, person);
        assertEquals(404, response.getStatus());
        verify(userRepository).findById(1);
        verify(userRepository, never()).save(any(User.class));
    }

    //UPDATE person tests
    //UPDATE existing person, 200, success
    @Test
    public void updatePerson_200() {
        User user = new User();
        Person existingPerson = new Person();
        existingPerson.setId(1);
        ArrayList<Person> people = new ArrayList<>();
        people.add(existingPerson);
        user.setPeople(people);
        Person updatedPerson = new Person();
        when(userRepository.findById(1)).thenReturn(Optional.of(user));
        when(userRepository.save(user)).thenReturn(user);
        Response response = resource.updatePerson(1, 1, updatedPerson);
        assertEquals(200, response.getStatus());
        assertEquals(updatedPerson, response.getEntity());
        assertEquals(1, updatedPerson.getId());
        assertEquals(user, updatedPerson.getUser());
        assertFalse(user.getPeople().contains(existingPerson));
        assertTrue(user.getPeople().contains(updatedPerson));
        verify(userRepository).findById(1);
        verify(userRepository).save(user);
    }

    //UPDATE existing person, 404, user entity does not exist
    @Test
    public void updatePerson_404_1() {
        Person updatedPerson = new Person();
        when(userRepository.findById(1)).thenReturn(Optional.empty());
        Response response = resource.updatePerson(1, 1, updatedPerson);
        assertEquals(404, response.getStatus());
        verify(userRepository).findById(1);
        verify(userRepository, never()).save(any(User.class));
    }

    //UPDATE existing person, 404, selected person entity does not exist
    @Test
    public void updatePerson_404_2() {
        User user = new User();
        Person existingPerson = new Person();
        existingPerson.setId(1);
        ArrayList<Person> people = new ArrayList<>();
        people.add(existingPerson);
        user.setPeople(people);
        Person updatedPerson = new Person();
        when(userRepository.findById(1)).thenReturn(Optional.of(user));
        Response response = resource.updatePerson(1, 999, updatedPerson);
        assertEquals(404, response.getStatus());
        verify(userRepository).findById(1);
        verify(userRepository, never()).save(any(User.class));
    }

    //DELETE person tests
    //DELETE existing person, 204 success
    @Test
    public void deletePerson_204() {
        User user = new User();
        Person person = new Person();
        person.setId(1);
        ArrayList<Person> people = new ArrayList<>();
        people.add(person);
        user.setPeople(people);
        when(userRepository.findById(1)).thenReturn(Optional.of(user));
        when(userRepository.save(user)).thenReturn(user);
        Response response = resource.deletePerson(1, 1);
        assertEquals(204, response.getStatus());
        assertFalse(user.getPeople().contains(person));
        verify(userRepository).findById(1);
        verify(userRepository).save(user);
    }

    //DELETE existing person, 404, user entity does not exist
    @Test
    public void deletePerson_404_1() {
        when(userRepository.findById(1)).thenReturn(Optional.empty());
        Response response = resource.deletePerson(1,1);
        assertEquals(404, response.getStatus());
        verify(userRepository).findById(1);
        verify(userRepository, never()).save(any(User.class));
    }

    //DELETE existing person, 404, selected person entity does not exist
    @Test
    public void deletePerson_404_2() {
        User user = new User();
        Person existingPerson = new Person();
        existingPerson.setId(1);
        ArrayList<Person> people = new ArrayList<>();
        people.add(existingPerson);
        user.setPeople(people);
        when(userRepository.findById(1)).thenReturn(Optional.of(user));
        Response response = resource.deletePerson(1, 999);
        assertEquals(404, response.getStatus());
        verify(userRepository).findById(1);
        verify(userRepository, never()).save(any(User.class));
    }
}
