package edu.oswego.csc480.rest.gift_service;

import edu.oswego.csc480.entities.User;
import edu.oswego.csc480.repositories.UserRepository;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Path("user")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("user")
public class UserResource {

    private Logger log = LoggerFactory.getLogger(UserResource.class);

    @Inject
    private UserRepository userRepository;

    //Return a single user
    @GET
    @Path("/{id}")
    public Response getUser(@PathParam("id") Integer id) {
        log.info("Query for user {}.", id);
        return userRepository.findById(id)
                .map(user -> Response.ok(user).build())
                .orElse(Response.status(Response.Status.NOT_FOUND).build());
    }

    @PUT
    @Path("/{id}")
    public Response updateUser(@PathParam("id") Integer id, User updatedUser) {
        log.info("Request to update user {} received.", id);
        User existingUser = userRepository.findById(id)
                .orElse(null);
        if(existingUser == null) {
            log.warn("User {} does not exist.", id);
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        // Copy only profile fields. Saving the request body would replace the password hash and the
        // user's people, wish list and preferences with whatever the body left out.
        if (updatedUser.getFirstName() != null) existingUser.setFirstName(updatedUser.getFirstName());
        if (updatedUser.getSurname() != null) existingUser.setSurname(updatedUser.getSurname());
        if (updatedUser.getEmail() != null) existingUser.setEmail(updatedUser.getEmail());
        if (updatedUser.getUsername() != null) existingUser.setUsername(updatedUser.getUsername());
        User savedUser = userRepository.save(existingUser);
        log.info("User {} updated successfully.", id);
        return Response.ok(savedUser).build();
    }

    @DELETE
    @Path("/{id}")
    public Response deleteUser(@PathParam("id") Integer id) {
        log.info("Deletion request from user {} received.", id);
        User existingUser = userRepository.findById(id)
                .orElse(null);
        if(existingUser == null) {
            log.warn("User {} does not exist.", id);
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        userRepository.deleteById(id);
        log.info("User {} has been deleted.", id);
        return Response.noContent().build();
    }
}
