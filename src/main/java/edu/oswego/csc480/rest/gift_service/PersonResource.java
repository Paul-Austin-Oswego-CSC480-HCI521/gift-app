package edu.oswego.csc480.rest.gift_service;
import edu.oswego.csc480.entities.UserAttribute;
import java.util.Map;
import java.util.HashMap;
import edu.oswego.csc480.entities.Person;
import edu.oswego.csc480.entities.User;
import edu.oswego.csc480.repositories.UserRepository;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;
import java.util.Optional;

@Path("/user/{user_id}/person")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RolesAllowed("user")
public class PersonResource {

    @Inject
    private UserRepository userRepository;

    private Logger log = LoggerFactory.getLogger(PersonResource.class);

    //Returns all people belonging to the current user
    @GET
    public Response getPeople(@PathParam("user_id") Integer uid) {
        log.info("User {} requested a list of all their people", uid);
        Optional<User> user = userRepository.findById(uid);
        if (user.isEmpty()) {
            log.debug("User {} does not exist", uid);
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        List<Person> people = user.get().getPeople();
        return Response.ok(people).build();
    }

    //Returns one person by ID with preferences
    @GET
    @Path("/{pid}")
    public Response getPerson(@PathParam("user_id") Integer uid,
                            @PathParam("pid") Integer pid) {
        log.info("User {} requested person {}.", uid, pid);

        Optional<User> user = userRepository.findById(uid);

        if (user.isEmpty()) {
            log.warn("User {} does not exist.", uid);
            return Response.status(Response.Status.NOT_FOUND).build();
        }

        Person person = user.get().getPeople().stream()
                .filter(p -> p.getId().equals(pid))
                .findFirst()
                .orElse(null);

        if (person == null) {
            log.debug("Person {} does not exist.", pid);
            return Response.status(Response.Status.NOT_FOUND).build();
        }

        Map<String, Object> result = new HashMap<>();

        result.put("id", person.getId());
        result.put("firstName", person.getFirstName());
        result.put("lastName", person.getLastName());
        result.put("fullName", person.getFullName());
        result.put("email", person.getEmail());
        result.put("attributes", person.getAttributes());
        result.put("gifts", person.getGifts());

        Map<String, Object> preferences = new HashMap<>();

        String email = person.getEmail();

        if (email != null && !email.isBlank()) {

            Optional<User> matchedUser =
                    userRepository.findByEmail(email.trim());

            if (matchedUser.isPresent()) {

                List<UserAttribute> attributes =
                        matchedUser.get().getAttributes();

                if (attributes != null && !attributes.isEmpty()) {

                    UserAttribute pref = attributes.get(0);

                    preferences.put("favoriteColor", pref.getFavoriteColor());
                    preferences.put("shirtSize", pref.getShirtSize());
                    preferences.put("pantSize", pref.getPantSize());
                    preferences.put("shoeSize", pref.getShoeSize());
                    preferences.put("jacketSize", pref.getJacketSize());
                    preferences.put("dressSize", pref.getDressSize());
                    preferences.put("preferredFit", pref.getPreferredFit());
                    preferences.put("styleDescription", pref.getStyleDescription());
                    preferences.put("favoriteBrands", pref.getFavoriteBrands());
                    preferences.put("favoriteFoods", pref.getFavoriteFoods());
                    preferences.put("favoriteDrinks", pref.getFavoriteDrinks());
                    preferences.put("ringSize", pref.getRingSize());
                    preferences.put("metalPreference", pref.getMetalPreference());
                    preferences.put("likes", pref.getLikes());
                    preferences.put("dislikes", pref.getDislikes());
                    preferences.put("interests", pref.getInterests());
                }
            }
        }

    result.put("preferences", preferences);

    return Response.ok(result).build();
}

    //Create a new person for the current user
    @POST
    public Response createPerson(@PathParam("user_id") Integer uid, Person person) {
        log.info("User {} requested creation of new person.", uid);
        if (person == null || isBlank(person.getFirstName()) || isBlank(person.getLastName())) {
            log.debug("Request does not provide a person with a first and last name.");
            return Response.status(Response.Status.BAD_REQUEST).build();
        }
        Optional<User> optUser = userRepository.findById(uid);
        if (optUser.isEmpty()) {
            log.warn("User {} does not exist.", uid);
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        User user = optUser.get();
        person.setUser(user);
        user.getPeople().add(person);
        User savedUser = userRepository.save(user);
        return Response
                .status(Response.Status.CREATED)
                .entity(person)
                .build();
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    //Updates an existing person
    @PUT
    @Path("/{pid}")
    public Response updatePerson(@PathParam("user_id") Integer uid,
                                 @PathParam("pid") Integer pid,
                                 Person updatedPerson) {
        log.info("User {} is attempting to update person {}.", uid, pid);
        Optional<User> optUser = userRepository.findById(uid);
        if (optUser.isEmpty()) {
            log.warn("User {} does not exist.", uid);
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        User user = optUser.get();
        Person existingPerson = user.getPeople().stream()
                .filter(p -> p.getId().equals(pid))
                .findFirst()
                .orElse(null);
        if (existingPerson == null) {
            log.debug("Person {} does not exist.", pid);
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        updatedPerson.setId(pid);
        updatedPerson.setUser(user);
        user.getPeople().remove(existingPerson);
        user.getPeople().add(updatedPerson);
        userRepository.save(user);
        return Response.ok(updatedPerson).build();
    }

    //Deleting a person
    @DELETE
    @Path("/{pid}")
    public Response deletePerson(@PathParam("user_id") Integer uid,
                                 @PathParam("pid") Integer pid) {
        log.info("User {} is trying to delete person {}", uid, pid);
        Optional<User> optUser = userRepository.findById(uid);
        if (optUser.isEmpty()) {
            log.warn("User {} does not exist.", uid);
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        User user = optUser.get();
        Person person = user.getPeople().stream()
                .filter(p -> p.getId().equals(pid))
                .findFirst()
                .orElse(null);
        if (person == null) {
            log.debug("Person {} does not exist.", pid);
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        user.getPeople().remove(person);
        userRepository.save(user);
        return Response.noContent().build();
    }
}
